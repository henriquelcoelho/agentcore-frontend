import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { agents, agentEndpoints, type InsertAgent, type InsertAgentEndpoint } from "../../drizzle/schema";
import { 
  getUserAgents, 
  getAgentById, 
  getAgentEndpoints,
  getDefaultAwsCredential,
} from "../db";
import {
  createAgent as awsCreateAgent,
  getAgent as awsGetAgent,
  listAgents as awsListAgents,
  deleteAgent as awsDeleteAgent,
  handleAwsError,
  type AwsCredentials,
} from "../services/aws-agentcore";

export const agentsRouter = router({
  /**
   * List all agents for the current user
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
   * Create a new agent
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        modelId: z.string(),
        instructions: z.string().optional(),
        framework: z.enum(["strands", "langgraph", "crewai", "openai", "autogen", "custom"]).optional(),
        protocol: z.enum(["http", "mcp", "a2a"]).default("http"),
        credentialId: z.number().optional(),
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
      let credential;
      if (input.credentialId) {
        const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
        const { and, eq } = await import("drizzle-orm");
        const result = await db.select().from(awsCreds)
          .where(and(eq(awsCreds.id, input.credentialId), eq(awsCreds.userId, ctx.user.id)))
          .limit(1);
        credential = result[0];
      } else {
        credential = await getDefaultAwsCredential(ctx.user.id);
      }

      if (!credential) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No AWS credentials found. Please add AWS credentials first.",
        });
      }

      try {
        // Create agent in AWS
        const awsAgent = await awsCreateAgent(
          {
            accessKeyId: credential.accessKeyId,
            secretAccessKey: credential.secretAccessKey,
            region: credential.region,
          },
          {
            agentName: input.name,
            description: input.description,
            foundationModel: input.modelId,
            instruction: input.instructions,
          }
        );

        // Save to database
        const newAgent: InsertAgent = {
          userId: ctx.user.id,
          credentialId: credential.id,
          agentRuntimeArn: awsAgent?.agentArn,
          agentRuntimeId: awsAgent?.agentId,
          name: input.name,
          description: input.description,
          modelId: input.modelId,
          instructions: input.instructions,
          framework: input.framework,
          protocol: input.protocol,
          status: awsAgent?.agentStatus === "CREATING" ? "creating" : "active",
        };

        const result = await db.insert(agents).values(newAgent);
        const agentId = Number((result as any).insertId);

        return {
          id: agentId,
          ...newAgent,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),

  /**
   * Update an existing agent
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        instructions: z.string().optional(),
        status: z.enum(["creating", "active", "failed", "deleting"]).optional(),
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

      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }

      const updateData: Partial<InsertAgent> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.instructions !== undefined) updateData.instructions = input.instructions;
      if (input.status !== undefined) updateData.status = input.status;

      const { eq } = await import("drizzle-orm");
      await db.update(agents)
        .set(updateData)
        .where(eq(agents.id, input.id));

      return { success: true };
    }),

  /**
   * Delete an agent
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

      const agent = await getAgentById(input.id, ctx.user.id);
      if (!agent) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Agent not found",
        });
      }

      // Get AWS credentials
      const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const credResult = await db.select().from(awsCreds)
        .where(eq(awsCreds.id, agent.credentialId))
        .limit(1);
      const credential = credResult[0];

      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      try {
        // Delete from AWS if agentRuntimeId exists
        if (agent.agentRuntimeId) {
          await awsDeleteAgent(
            {
              accessKeyId: credential.accessKeyId,
              secretAccessKey: credential.secretAccessKey,
              region: credential.region,
            },
            agent.agentRuntimeId
          );
        }

        // Delete from database
        const { eq: eqDel } = await import("drizzle-orm");
        await db.delete(agents).where(eqDel(agents.id, input.id));

        return { success: true };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),

  /**
   * Sync agents from AWS
   */
  syncFromAws: protectedProcedure
    .input(z.object({ credentialId: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get AWS credentials
      let credential;
      if (input.credentialId) {
        const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
        const { and, eq } = await import("drizzle-orm");
        const result = await db.select().from(awsCreds)
          .where(and(eq(awsCreds.id, input.credentialId), eq(awsCreds.userId, ctx.user.id)))
          .limit(1);
        credential = result[0];
      } else {
        credential = await getDefaultAwsCredential(ctx.user.id);
      }

      if (!credential) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No AWS credentials found",
        });
      }

      try {
        const awsAgents = await awsListAgents({
          accessKeyId: credential.accessKeyId,
          secretAccessKey: credential.secretAccessKey,
          region: credential.region,
        });

        let syncedCount = 0;

        for (const awsAgent of awsAgents) {
          // Check if agent already exists
          const { and, eq } = await import("drizzle-orm");
          const existingResult = await db.select().from(agents)
            .where(and(eq(agents.userId, ctx.user.id), eq(agents.agentRuntimeId, awsAgent.agentId!)))
            .limit(1);
          const existing = existingResult[0];

          if (!existing) {
            // Create new agent record
            await db.insert(agents).values({
              userId: ctx.user.id,
              credentialId: credential.id,
              agentRuntimeId: awsAgent.agentId,
              name: awsAgent.agentName || "Unnamed Agent",
              status: awsAgent.agentStatus === "PREPARED" ? "active" : "creating",
            });
            syncedCount++;
          }
        }

        return { success: true, syncedCount };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),
});
