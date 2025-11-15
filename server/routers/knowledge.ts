import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { knowledgeBases, dataSources, awsCredentials, type InsertKnowledgeBase, type InsertDataSource } from "../../drizzle/schema";
import { getUserKnowledgeBases, getKnowledgeBaseById, getKnowledgeBaseDataSources } from "../db";
import { eq, and } from "drizzle-orm";
import { callKnowledgeBaseService, callBedrockRuntimeService } from "../services/python-bridge";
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
   * Create a new knowledge base in AWS Bedrock
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        vectorStoreType: z.enum(["opensearch", "pinecone", "redis", "rds"]).default("opensearch"),
        embeddingModelArn: z.string().optional(),
        credentialId: z.number(),
        roleArn: z.string(),
        collectionArn: z.string().optional(),
        vectorIndexName: z.string().optional(),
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

      // Call Python service to create knowledge base in AWS
      const result = await callKnowledgeBaseService(
        'create_knowledge_base',
        {
          name: input.name,
          description: input.description,
          roleArn: input.roleArn,
          embeddingModelArn: input.embeddingModelArn,
          storageType: input.vectorStoreType.toUpperCase() + '_SERVERLESS',
          collectionArn: input.collectionArn,
          vectorIndexName: input.vectorIndexName || 'bedrock-knowledge-base-default-index',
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
          message: result.error || "Failed to create knowledge base in AWS",
        });
      }

      // Save knowledge base reference in local database
      const newKb: InsertKnowledgeBase = {
        userId: ctx.user.id,
        credentialId: input.credentialId,
        name: input.name,
        knowledgeBaseId: result.data.knowledgeBaseId,
        knowledgeBaseArn: result.data.knowledgeBaseArn,
        description: input.description,
        vectorStoreType: input.vectorStoreType,
        embeddingModelArn: input.embeddingModelArn,
        status: result.data.status === 'CREATING' ? 'creating' : result.data.status === 'ACTIVE' ? 'active' : 'failed',
      };

      const insertResult = await db.insert(knowledgeBases).values(newKb);
      const kbId = Number((insertResult as any).insertId);

      return {
        id: kbId,
        ...newKb,
        ...result.data,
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
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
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

      // Delete from AWS if knowledgeBaseId exists
      if (kb.knowledgeBaseId) {
        const result = await callKnowledgeBaseService(
          'delete_knowledge_base',
          { knowledgeBaseId: kb.knowledgeBaseId },
          { accessKeyId, secretAccessKey, region: credential.region }
        );

        if (!result.success) {
          console.warn('Failed to delete knowledge base from AWS:', result.error);
        }
      }

      // Delete from local database
      await db.delete(knowledgeBases).where(eq(knowledgeBases.id, input.id));

      return { success: true };
    }),

  /**
   * Create data source for knowledge base
   */
  createDataSource: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        name: z.string().min(1),
        description: z.string().optional(),
        bucketArn: z.string(),
        inclusionPrefixes: z.array(z.string()).optional(),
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

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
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

      // Create data source in AWS
      const result = await callKnowledgeBaseService(
        'create_data_source',
        {
          knowledgeBaseId: kb.knowledgeBaseId!,
          name: input.name,
          description: input.description,
          bucketArn: input.bucketArn,
          inclusionPrefixes: input.inclusionPrefixes,
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to create data source in AWS",
        });
      }

      // Save data source reference in local database
      const newDataSource: InsertDataSource = {
        knowledgeBaseId: input.knowledgeBaseId,
        name: input.name,
        dataSourceId: result.data.dataSourceId,
        sourceType: 's3',
        s3BucketName: input.bucketArn.split('/').pop() || '',
        status: result.data.status === 'CREATING' ? 'creating' : result.data.status === 'AVAILABLE' ? 'active' : 'failed',
      };

      const insertResult = await db.insert(dataSources).values(newDataSource);
      const dataSourceId = Number((insertResult as any).insertId);

      return {
        id: dataSourceId,
        ...newDataSource,
        ...result.data,
      };
    }),

  /**
   * Start ingestion job for data source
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
      const dsResult = await db.select().from(dataSources)
        .where(eq(dataSources.id, input.dataSourceId))
        .limit(1);
      
      const dataSource = dsResult[0];
      if (!dataSource) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Data source not found",
        });
      }

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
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

      // Start ingestion job
      const result = await callKnowledgeBaseService(
        'start_ingestion_job',
        {
          knowledgeBaseId: kb.knowledgeBaseId!,
          dataSourceId: dataSource.dataSourceId!,
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to start ingestion job",
        });
      }

      return result.data;
    }),

  /**
   * Retrieve relevant documents from knowledge base
   */
  retrieve: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        query: z.string().min(1),
        numberOfResults: z.number().min(1).max(100).default(5),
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

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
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

      // Call retrieve via runtime service
      const result = await callBedrockRuntimeService(
        'retrieve',
        {
          knowledgeBaseId: kb.knowledgeBaseId!,
          retrievalQuery: { text: input.query },
          retrievalConfiguration: {
            vectorSearchConfiguration: {
              numberOfResults: input.numberOfResults,
            }
          }
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to retrieve documents",
        });
      }

      return result.data;
    }),

  /**
   * Retrieve and generate response using knowledge base
   */
  retrieveAndGenerate: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        query: z.string().min(1),
        modelArn: z.string().optional(),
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

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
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

      // Call retrieve_and_generate via runtime service
      const result = await callBedrockRuntimeService(
        'retrieve_and_generate',
        {
          input: { text: input.query },
          retrieveAndGenerateConfiguration: {
            type: 'KNOWLEDGE_BASE',
            knowledgeBaseConfiguration: {
              knowledgeBaseId: kb.knowledgeBaseId!,
              modelArn: input.modelArn || 'arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0',
            }
          }
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to generate response",
        });
      }

      return result.data;
    }),

  /**
   * Upload document to S3 and create data source
   */
  uploadDocument: protectedProcedure
    .input(
      z.object({
        knowledgeBaseId: z.number(),
        fileName: z.string(),
        fileContent: z.string(), // base64
        fileType: z.string(),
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

      // Get AWS credentials
      const credResult = await db.select().from(awsCredentials).where(eq(awsCredentials.id, kb.credentialId)).limit(1);
      const credential = credResult[0];

      if (!credential) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "AWS credentials not found",
        });
      }

      // Upload to S3 using storagePut
      const { storagePut } = await import("../storage");
      const fileBuffer = Buffer.from(input.fileContent, 'base64');
      const fileKey = `knowledge-bases/${kb.knowledgeBaseId}/documents/${Date.now()}-${input.fileName}`;
      
      const uploadResult = await storagePut(fileKey, fileBuffer, input.fileType);

      if (!uploadResult || !uploadResult.url) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to upload document to S3",
        });
      }

      // Get S3 bucket ARN from environment or construct it
      // Note: In production, you should get this from environment variables
      const bucketArn = `arn:aws:s3:::${process.env.S3_BUCKET_NAME || 'bedrock-kb-documents'}`;

      // Decrypt credentials
      const accessKeyId = decrypt(credential.accessKeyId);
      const secretAccessKey = decrypt(credential.secretAccessKey);

      // Check if data source exists, if not create one
      const existingDataSources = await db.select().from(dataSources)
        .where(eq(dataSources.knowledgeBaseId, input.knowledgeBaseId))
        .limit(1);

      let dataSourceId: string;
      let localDataSourceId: number;

      if (existingDataSources.length === 0) {
        // Create data source
        const dsResult = await callKnowledgeBaseService(
          'create_data_source',
          {
            knowledgeBaseId: kb.knowledgeBaseId!,
            name: `${kb.name} Documents`,
            description: 'Auto-created data source for uploaded documents',
            bucketArn,
            inclusionPrefixes: [`knowledge-bases/${kb.knowledgeBaseId}/`],
          },
          { accessKeyId, secretAccessKey, region: credential.region }
        );

        if (!dsResult.success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: dsResult.error || "Failed to create data source",
          });
        }

        dataSourceId = dsResult.data.dataSourceId;

        // Save to database
        const newDataSource: InsertDataSource = {
          knowledgeBaseId: input.knowledgeBaseId,
          name: `${kb.name} Documents`,
          dataSourceId: dataSourceId,
          sourceType: 's3',
          s3BucketName: bucketArn.split('/').pop() || '',
          status: 'active',
        };

        const insertResult = await db.insert(dataSources).values(newDataSource);
        localDataSourceId = Number((insertResult as any).insertId);
      } else {
        dataSourceId = existingDataSources[0].dataSourceId!;
        localDataSourceId = existingDataSources[0].id;
      }

      // Start ingestion job
      const ingestionResult = await callKnowledgeBaseService(
        'start_ingestion_job',
        {
          knowledgeBaseId: kb.knowledgeBaseId!,
          dataSourceId,
        },
        { accessKeyId, secretAccessKey, region: credential.region }
      );

      if (!ingestionResult.success) {
        console.warn('Failed to start ingestion job:', ingestionResult.error);
      }

      return {
        success: true,
        fileUrl: uploadResult.url,
        fileKey,
        dataSourceId: localDataSourceId,
        ingestionJobId: ingestionResult.success ? ingestionResult.data.ingestionJobId : null,
        ingestionStatus: ingestionResult.success ? ingestionResult.data.status : 'failed',
      };
    }),
});
