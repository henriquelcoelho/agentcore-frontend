import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { knowledgeBases, dataSources, type InsertKnowledgeBase, type InsertDataSource } from "../../drizzle/schema";
import { getUserKnowledgeBases, getKnowledgeBaseById, getKnowledgeBaseDataSources, getDefaultAwsCredential } from "../db";
import { eq, and } from "drizzle-orm";
import {
  createKnowledgeBase as awsCreateKnowledgeBase,
  getKnowledgeBase as awsGetKnowledgeBase,
  listKnowledgeBases as awsListKnowledgeBases,
  deleteKnowledgeBase as awsDeleteKnowledgeBase,
  createDataSource as awsCreateDataSource,
  startIngestionJob as awsStartIngestionJob,
  retrieve as awsRetrieve,
  retrieveAndGenerate as awsRetrieveAndGenerate,
  handleAwsError,
} from "../services/aws-agentcore";

export const knowledgeRouter = router({
  /**
   * List all knowledge bases for the current user
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserKnowledgeBases(ctx.user.id);
  }),

  /**
   * Get a specific knowledge base by ID
   */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const kb = await getKnowledgeBaseById(input.id, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }
      return kb;
    }),

  /**
   * Get data sources for a knowledge base
   */
  getDataSources: protectedProcedure
    .input(z.object({ knowledgeBaseId: z.number() }))
    .query(async ({ ctx, input }) => {
      const kb = await getKnowledgeBaseById(input.knowledgeBaseId, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }
      return getKnowledgeBaseDataSources(input.knowledgeBaseId);
    }),

  /**
   * Create a new knowledge base
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        vectorStoreType: z.enum(["opensearch", "pinecone", "redis", "rds"]).default("opensearch"),
        embeddingModelArn: z.string().optional(),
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
        const result = await db
          .select()
          .from(awsCreds)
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

      // Note: This is a simplified example. In production, you would need to:
      // 1. Create IAM role for Bedrock
      // 2. Set up vector store (OpenSearch, Pinecone, etc.)
      // 3. Configure proper permissions

      const newKb: InsertKnowledgeBase = {
        userId: ctx.user.id,
        credentialId: credential.id,
        name: input.name,
        description: input.description,
        vectorStoreType: input.vectorStoreType,
        embeddingModelArn: input.embeddingModelArn,
        status: "creating",
      };

      const result = await db.insert(knowledgeBases).values(newKb);
      const kbId = Number((result as any).insertId);

      return {
        id: kbId,
        ...newKb,
      };
    }),

  /**
   * Update a knowledge base
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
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

      const kb = await getKnowledgeBaseById(input.id, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      const updateData: Partial<InsertKnowledgeBase> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.status !== undefined) updateData.status = input.status;

      await db.update(knowledgeBases).set(updateData).where(eq(knowledgeBases.id, input.id));

      return { success: true };
    }),

  /**
   * Delete a knowledge base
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

      const kb = await getKnowledgeBaseById(input.id, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      // Get AWS credentials
      const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
      const credResult = await db.select().from(awsCreds).where(eq(awsCreds.id, kb.credentialId)).limit(1);
      const credential = credResult[0];

      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      try {
        // Delete from AWS if knowledgeBaseId exists
        if (kb.knowledgeBaseId) {
          await awsDeleteKnowledgeBase(
            {
              accessKeyId: credential.accessKeyId,
              secretAccessKey: credential.secretAccessKey,
              region: credential.region,
            },
            kb.knowledgeBaseId
          );
        }

        // Delete from database
        await db.delete(knowledgeBases).where(eq(knowledgeBases.id, input.id));

        return { success: true };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),

  /**
   * Create a data source for a knowledge base
   */
  createDataSource: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        name: z.string().min(1),
        sourceType: z.enum(["s3", "web", "confluence", "salesforce", "sharepoint"]).default("s3"),
        s3BucketName: z.string().optional(),
        s3Prefix: z.string().optional(),
        configuration: z.any().optional(),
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

      const kb = await getKnowledgeBaseById(input.knowledgeBaseId, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      const newDs: InsertDataSource = {
        knowledgeBaseId: input.knowledgeBaseId,
        name: input.name,
        sourceType: input.sourceType,
        s3BucketName: input.s3BucketName,
        s3Prefix: input.s3Prefix,
        configuration: input.configuration,
        status: "creating",
      };

      const result = await db.insert(dataSources).values(newDs);
      const dsId = Number((result as any).insertId);

      return {
        id: dsId,
        ...newDs,
      };
    }),

  /**
   * Start ingestion job for a data source
   */
  startIngestion: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        dataSourceId: z.number(),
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

      const kb = await getKnowledgeBaseById(input.knowledgeBaseId, ctx.user.id);
      if (!kb) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      // Get data source
      const dsResult = await db.select().from(dataSources).where(eq(dataSources.id, input.dataSourceId)).limit(1);
      const ds = dsResult[0];

      if (!ds) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Data source not found",
        });
      }

      // Get AWS credentials
      const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
      const credResult = await db.select().from(awsCreds).where(eq(awsCreds.id, kb.credentialId)).limit(1);
      const credential = credResult[0];

      if (!credential || !kb.knowledgeBaseId || !ds.dataSourceId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Missing required AWS resources",
        });
      }

      try {
        const job = await awsStartIngestionJob(
          {
            accessKeyId: credential.accessKeyId,
            secretAccessKey: credential.secretAccessKey,
            region: credential.region,
          },
          kb.knowledgeBaseId,
          ds.dataSourceId
        );

        // Update last ingestion time
        await db.update(dataSources).set({ lastIngestionAt: new Date() }).where(eq(dataSources.id, input.dataSourceId));

        return { success: true, jobId: job?.ingestionJobId };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),

  /**
   * Retrieve information from knowledge base
   */
  retrieve: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        query: z.string().min(1),
        numberOfResults: z.number().default(5),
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

      const kb = await getKnowledgeBaseById(input.knowledgeBaseId, ctx.user.id);
      if (!kb || !kb.knowledgeBaseId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      // Get AWS credentials
      const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
      const credResult = await db.select().from(awsCreds).where(eq(awsCreds.id, kb.credentialId)).limit(1);
      const credential = credResult[0];

      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      try {
        const results = await awsRetrieve(
          {
            accessKeyId: credential.accessKeyId,
            secretAccessKey: credential.secretAccessKey,
            region: credential.region,
          },
          {
            knowledgeBaseId: kb.knowledgeBaseId,
            retrievalQuery: {
              text: input.query,
            },
            retrievalConfiguration: {
              vectorSearchConfiguration: {
                numberOfResults: input.numberOfResults,
              },
            },
          }
        );

        return { success: true, results };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),

  /**
   * Retrieve and generate response using knowledge base
   */
  retrieveAndGenerate: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        query: z.string().min(1),
        modelArn: z.string(),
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

      const kb = await getKnowledgeBaseById(input.knowledgeBaseId, ctx.user.id);
      if (!kb || !kb.knowledgeBaseId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Knowledge base not found",
        });
      }

      // Get AWS credentials
      const { awsCredentials: awsCreds } = await import("../../drizzle/schema");
      const credResult = await db.select().from(awsCreds).where(eq(awsCreds.id, kb.credentialId)).limit(1);
      const credential = credResult[0];

      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      try {
        const response = await awsRetrieveAndGenerate(
          {
            accessKeyId: credential.accessKeyId,
            secretAccessKey: credential.secretAccessKey,
            region: credential.region,
          },
          {
            input: {
              text: input.query,
            },
            retrieveAndGenerateConfiguration: {
              type: "KNOWLEDGE_BASE",
              knowledgeBaseConfiguration: {
                knowledgeBaseId: kb.knowledgeBaseId,
                modelArn: input.modelArn,
              },
            },
          }
        );

        return { success: true, response };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: handleAwsError(error),
        });
      }
    }),
});
