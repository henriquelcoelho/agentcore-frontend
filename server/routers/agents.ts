import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { agents, agentEndpoints, awsCredentials, type InsertAgent } from "../../drizzle/schema";
import { 
  getUserAgents, 
  getAgentById, 
  getAgentEndpoints,
} from "../db";
import { eq, and } from "drizzle-orm";
import { callBedrockAgentService, callBedrockRuntimeService } from "../services/python-bridge";
import { trackInteraction, trackError } from "../services/analytics-tracker";
import crypto from "crypto";

// Encryption helpers
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-encryption-key-change-in-production';
const ALGORITHM = 'aes-256-cbc';

function decrypt(encrypted: string): string {
  const parts = encrypted.split(':');
  const iv = Buffer.from(parts.shift()!, 'hex');
  const encryptedText = Buffer.from(parts.join(':'), 'hex');
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

export const agentsRouter = router({
  /**
   * List all agents for the current user (from local DB)
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserAgents(ctx.user.id);
  }),

  /**
   * Get a specific agent by ID
   */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }
      return agent;
    }),

  /**
   * Get endpoints for a specific agent
   */
  getEndpoints: protectedProcedure
    .input(z.object({ agentId: z.number() }))
    .query(async ({ ctx, input }) => {
      const agent = await getAgentById(input.agentId, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }
      return getAgentEndpoints(input.agentId);
    }),

  /**
   * Create a new agent in AWS Bedrock
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        modelId: z.string(),
        instructions: z.string().optional(),
        framework: z.enum(["strands", "langgraph", "crewai", "openai", "autogen", "custom"]).optional(),
        credentialId: z.number(),
        roleArn: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials)
        .where(and(eq(awsCredentials.id, input.credentialId), eq(awsCredentials.userId, ctx.user.id)))
        .limit(1);
      
      const credential = credResult[0];
      if (!credential) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "AWS credentials not found",
        });
      }

      // Decrypt credentials
      const accessKeyId = decrypt(credential.accessKeyId);
      const secretAccessKey = decrypt(credential.secretAccessKey);

      // Call Python service to create agent in AWS
      const result = await callBedrockAgentService(
        'create_agent',
        {
          name: input.name,
          description: input.description,
          modelId: input.modelId,
          instructions: input.instructions,
          roleArn: input.roleArn || '',
        },
        {
          accessKeyId,
          secretAccessKey,
          region: credential.region,
        }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to create agent in AWS",
        });
      }

      // Prepare agent (required before use)
      const prepareResult = await callBedrockAgentService(
        'prepare_agent',
        { agentId: result.data.agentId },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!prepareResult.success) {
        console.warn('Failed to prepare agent:', prepareResult.error);
      }

      // Create default alias
      const aliasResult = await callBedrockAgentService(
        'create_agent_alias',
        { 
          agentId: result.data.agentId,
          aliasName: 'prod',
          description: 'Production alias'
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      // Save agent reference in local database
      const newAgent: InsertAgent = {
        userId: ctx.user.id,
        credentialId: input.credentialId,
        name: input.name,
        agentRuntimeId: result.data.agentId,
        agentRuntimeArn: result.data.agentArn,
        modelId: input.modelId,
        description: input.description,
        instructions: input.instructions,
        framework: input.framework || 'custom',
        status: prepareResult.success ? 'active' : 'creating',
      };

      const insertResult = await db.insert(agents).values(newAgent);
      const agentId = Number((insertResult as any).insertId);

      return {
        id: agentId,
        ...newAgent,
        ...result.data,
        aliasId: aliasResult.success ? aliasResult.data.agentAliasId : null,
        prepared: prepareResult.success,
      };
    }),

  /**
   * Update agent configuration
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        instructions: z.string().optional(),
        modelId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get agent and verify ownership
      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }

      // Get credentials
      const credResult = await db.select().from(awsCredentials)
        .where(eq(awsCredentials.id, agent.credentialId))
        .limit(1);
      
      const credential = credResult[0];
      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      // Decrypt credentials
      const accessKeyId = decrypt(credential.accessKeyId);
      const secretAccessKey = decrypt(credential.secretAccessKey);

      // Call Python service to update agent in AWS
      const result = await callBedrockAgentService(
        'update_agent',
        {
          agentId: agent.agentRuntimeId,
          name: input.name || agent.name,
          description: input.description,
          instructions: input.instructions,
          modelId: input.modelId,
        },
        {
          accessKeyId,
          secretAccessKey,
          region: credential.region,
        }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to update agent in AWS",
        });
      }

      // Update local database
      const updateData: Partial<InsertAgent> = {};
      if (input.name) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.instructions !== undefined) updateData.instructions = input.instructions;
      if (input.modelId) updateData.modelId = input.modelId;
      if (result.data.agentStatus) updateData.status = result.data.agentStatus;

      await db.update(agents).set(updateData).where(eq(agents.id, input.id));

      return { success: true };
    }),

  /**
   * Delete agent
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get agent and verify ownership
      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }

      // Get credentials
      const credResult = await db.select().from(awsCredentials)
        .where(eq(awsCredentials.id, agent.credentialId))
        .limit(1);
      
      const credential = credResult[0];
      if (credential) {
        // Decrypt credentials
        const accessKeyId = decrypt(credential.accessKeyId);
        const secretAccessKey = decrypt(credential.secretAccessKey);

        // Call Python service to delete agent in AWS
        const result = await callBedrockAgentService(
          'delete_agent',
          {
            agentId: agent.agentRuntimeId,
            skipResourceInUseCheck: false,
          },
          {
            accessKeyId,
            secretAccessKey,
            region: credential.region,
          }
        );

        if (!result.success) {
          console.error('Failed to delete agent in AWS:', result.error);
          // Continue to delete from local DB even if AWS deletion fails
        }
      }

      // Delete from local database
      await db.delete(agents).where(eq(agents.id, input.id));

      return { success: true };
    }),

  /**
   * Sync agents from AWS to local database
   */
  sync: protectedProcedure
    .input(z.object({ credentialId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get credentials
      const credResult = await db.select().from(awsCredentials)
        .where(and(eq(awsCredentials.id, input.credentialId), eq(awsCredentials.userId, ctx.user.id)))
        .limit(1);
      
      const credential = credResult[0];
      if (!credential) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "AWS credentials not found",
        });
      }

      // Decrypt credentials
      const accessKeyId = decrypt(credential.accessKeyId);
      const secretAccessKey = decrypt(credential.secretAccessKey);

      // Call Python service to list agents from AWS
      const result = await callBedrockAgentService(
        'list_agents',
        { limit: 100 },
        {
          accessKeyId,
          secretAccessKey,
          region: credential.region,
        }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to sync agents from AWS",
        });
      }

      // Sync agents to local database
      let syncedCount = 0;
      for (const awsAgent of result.data.agents) {
        await db.insert(agents).values({
          userId: ctx.user.id,
          credentialId: input.credentialId,
          name: awsAgent.agentName,
          agentRuntimeId: awsAgent.agentId,
          status: awsAgent.agentStatus === 'CREATING' ? 'creating' : awsAgent.agentStatus === 'DELETING' ? 'deleting' : awsAgent.agentStatus === 'FAILED' ? 'failed' : 'active',
          description: awsAgent.description,
        }).onDuplicateKeyUpdate({
          set: {
            name: awsAgent.agentName,
            status: awsAgent.agentStatus,
            description: awsAgent.description,
          },
        });
        syncedCount++;
      }

      return { success: true, count: syncedCount };
    }),

  /**
   * Invoke agent with input text
   */
  invoke: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        inputText: z.string(),
        sessionId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get agent and verify ownership
      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }

      // Get credentials
      const credResult = await db.select().from(awsCredentials)
        .where(eq(awsCredentials.id, agent.credentialId))
        .limit(1);
      
      const credential = credResult[0];
      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      // Decrypt credentials
      const accessKeyId = decrypt(credential.accessKeyId);
      const secretAccessKey = decrypt(credential.secretAccessKey);

      // Track start time
      const startTime = Date.now();
      
      // Call Python service to invoke agent
      const result = await callBedrockRuntimeService(
        'invoke_agent',
        {
          agentId: agent.agentRuntimeId,
          inputText: input.inputText,
          sessionId: input.sessionId || `session-${Date.now()}`,
        },
        {
          accessKeyId,
          secretAccessKey,
          region: credential.region,
        }
      );

      const latencyMs = Date.now() - startTime;

      if (!result.success) {
        // Track error
        await trackError({
          agentId: input.id,
          userId: ctx.user.id,
          errorType: "InvocationError",
          errorMessage: result.error || "Failed to invoke agent",
          severity: "high",
          requestPayload: { inputText: input.inputText },
          responsePayload: result,
        });

        // Track failed interaction
        await trackInteraction({
          agentId: input.id,
          userId: ctx.user.id,
          sessionId: input.sessionId,
          inputText: input.inputText,
          outputText: "",
          inputTokens: 0,
          outputTokens: 0,
          latencyMs,
          status: "error",
          errorMessage: result.error,
          modelId: agent.modelId || "unknown",
          framework: agent.framework || undefined,
        });

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to invoke agent",
        });
      }

      // Estimate tokens (rough approximation: 1 token ≈ 4 characters)
      const inputTokens = Math.ceil(input.inputText.length / 4);
      const outputTokens = Math.ceil((result.data.output || "").length / 4);

      // Track successful interaction
      await trackInteraction({
        agentId: input.id,
        userId: ctx.user.id,
        sessionId: result.data.sessionId || input.sessionId,
        inputText: input.inputText,
        outputText: result.data.output || "",
        inputTokens,
        outputTokens,
        latencyMs,
        status: "success",
        modelId: agent.modelId || "unknown",
        framework: agent.framework || undefined,
      });

      // Save conversation history (long-term memory)
      const sessionId = result.data.sessionId || input.sessionId || `session-${Date.now()}`;
      
      // Get or create session
      const { agentSessions, conversationHistory } = await import("../../drizzle/schema");
      const existingSessions = await db.select().from(agentSessions)
        .where(eq(agentSessions.sessionId, sessionId))
        .limit(1);
      
      let localSessionId: number;
      if (existingSessions.length === 0) {
        // Create new session
        const insertResult = await db.insert(agentSessions).values({
          agentId: input.id,
          userId: ctx.user.id,
          sessionId,
          status: "active",
          metadata: null,
        });
        localSessionId = Number((insertResult as any).insertId);
      } else {
        localSessionId = existingSessions[0].id;
        // Update last activity
        await db.update(agentSessions)
          .set({ status: "active" })
          .where(eq(agentSessions.id, localSessionId));
      }

      // Save user message
      await db.insert(conversationHistory).values({
        sessionId: localSessionId,
        agentId: input.id,
        userId: ctx.user.id,
        role: "user",
        content: input.inputText,
        metadata: null,
        tokens: inputTokens,
      });

      // Save assistant response
      await db.insert(conversationHistory).values({
        sessionId: localSessionId,
        agentId: input.id,
        userId: ctx.user.id,
        role: "assistant",
        content: result.data.output || "",
        metadata: result.data.citations ? JSON.stringify({ citations: result.data.citations }) : null,
        tokens: outputTokens,
      });

      return result.data;
    }),
});
