import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { awsCredentials, type InsertAwsCredential } from "../../drizzle/schema";
import { getUserAwsCredentials, getDefaultAwsCredential } from "../db";
import { eq, and } from "drizzle-orm";
import * as crypto from "crypto";

// Simple encryption for credentials (in production, use AWS KMS or similar)
const ENCRYPTION_KEY = process.env.CREDENTIAL_ENCRYPTION_KEY || "default-key-change-in-production-32b";
const ALGORITHM = "aes-256-cbc";

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return iv.toString("hex") + ":" + encrypted;
}

function decrypt(text: string): string {
  const parts = text.split(":");
  const iv = Buffer.from(parts[0], "hex");
  const encryptedText = parts[1];
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let decrypted = decipher.update(encryptedText, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export const credentialsRouter = router({
  /**
   * List all AWS credentials for the current user
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    const creds = await getUserAwsCredentials(ctx.user.id);
    // Don't return the actual secret keys
    return creds.map((c) => ({
      ...c,
      secretAccessKey: "***hidden***",
    }));
  }),

  /**
   * Get default AWS credential
   */
  getDefault: protectedProcedure.query(async ({ ctx }) => {
    const cred = await getDefaultAwsCredential(ctx.user.id);
    if (!cred) return null;
    return {
      ...cred,
      secretAccessKey: "***hidden***",
    };
  }),

  /**
   * Add new AWS credentials
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        accessKeyId: z.string().min(1),
        secretAccessKey: z.string().min(1),
        region: z.string().default("us-east-1"),
        isDefault: z.boolean().default(false),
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

      // Encrypt the secret access key
      const encryptedSecret = encrypt(input.secretAccessKey);

      // If this is set as default, unset other defaults
      if (input.isDefault) {
        await db
          .update(awsCredentials)
          .set({ isDefault: false })
          .where(eq(awsCredentials.userId, ctx.user.id));
      }

      const newCred: InsertAwsCredential = {
        userId: ctx.user.id,
        name: input.name,
        accessKeyId: input.accessKeyId,
        secretAccessKey: encryptedSecret,
        region: input.region,
        isDefault: input.isDefault,
      };

      const result = await db.insert(awsCredentials).values(newCred);
      const credId = Number((result as any).insertId);

      return {
        id: credId,
        ...newCred,
        secretAccessKey: "***hidden***",
      };
    }),

  /**
   * Update AWS credentials
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        accessKeyId: z.string().min(1).optional(),
        secretAccessKey: z.string().min(1).optional(),
        region: z.string().optional(),
        isDefault: z.boolean().optional(),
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

      // Verify ownership
      const existing = await db
        .select()
        .from(awsCredentials)
        .where(and(eq(awsCredentials.id, input.id), eq(awsCredentials.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Credential not found",
        });
      }

      const updateData: Partial<InsertAwsCredential> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.accessKeyId !== undefined) updateData.accessKeyId = input.accessKeyId;
      if (input.secretAccessKey !== undefined) {
        updateData.secretAccessKey = encrypt(input.secretAccessKey);
      }
      if (input.region !== undefined) updateData.region = input.region;
      if (input.isDefault !== undefined) {
        updateData.isDefault = input.isDefault;
        // If setting as default, unset other defaults
        if (input.isDefault) {
          await db
            .update(awsCredentials)
            .set({ isDefault: false })
            .where(eq(awsCredentials.userId, ctx.user.id));
        }
      }

      await db.update(awsCredentials).set(updateData).where(eq(awsCredentials.id, input.id));

      return { success: true };
    }),

  /**
   * Delete AWS credentials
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

      // Verify ownership
      const existing = await db
        .select()
        .from(awsCredentials)
        .where(and(eq(awsCredentials.id, input.id), eq(awsCredentials.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Credential not found",
        });
      }

      await db.delete(awsCredentials).where(eq(awsCredentials.id, input.id));

      return { success: true };
    }),

  /**
   * Test AWS credentials
   */
  test: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Get credential
      const cred = await db
        .select()
        .from(awsCredentials)
        .where(and(eq(awsCredentials.id, input.id), eq(awsCredentials.userId, ctx.user.id)))
        .limit(1);

      if (!cred[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Credential not found",
        });
      }

      try {
        // Test credentials using Python STS GetCallerIdentity
        const { callPythonService } = await import("../services/python-bridge");
        const decryptedSecret = decrypt(cred[0].secretAccessKey);

        const result = await callPythonService({
          service: "config",
          method: "test_credentials",
          params: {},
          credentials: {
            accessKeyId: cred[0].accessKeyId,
            secretAccessKey: decryptedSecret,
            region: cred[0].region,
          },
        });

        if (result.success && result.data) {
          return {
            success: true,
            message: "Credenciais v\u00e1lidas",
            accountId: result.data.accountId,
            arn: result.data.arn,
          };
        } else {
          return {
            success: false,
            message: result.error || "Falha ao validar credenciais",
          };
        }
      } catch (error: any) {
        return {
          success: false,
          message: error.message || "Erro ao testar credenciais",
        };
      }
    }),
});
