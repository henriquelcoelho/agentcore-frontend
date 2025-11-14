import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { a2aServers, type InsertA2aServer } from "../../drizzle/schema";
import { getUserA2aServers } from "../db";
import { eq, and } from "drizzle-orm";

export const a2aRouter = router({
  /**
   * List all A2A servers for the current user
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserA2aServers(ctx.user.id);
  }),

  /**
   * Get a specific A2A server by ID
   */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const result = await db
        .select()
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!result[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      return result[0];
    }),

  /**
   * Create a new A2A server (import external agent)
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        endpoint: z.string().url(),
        protocol: z.string().default("a2a"),
        authentication: z.any().optional(),
        capabilities: z.array(z.string()).optional(),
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

      const newA2a: InsertA2aServer = {
        userId: ctx.user.id,
        name: input.name,
        description: input.description,
        endpoint: input.endpoint,
        protocol: input.protocol,
        authentication: input.authentication,
        capabilities: input.capabilities,
        status: "active",
      };

      const result = await db.insert(a2aServers).values(newA2a);
      const a2aId = Number((result as any).insertId);

      return {
        id: a2aId,
        ...newA2a,
      };
    }),

  /**
   * Update an A2A server
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        endpoint: z.string().url().optional(),
        authentication: z.any().optional(),
        capabilities: z.array(z.string()).optional(),
        status: z.enum(["active", "inactive", "failed"]).optional(),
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
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      const updateData: Partial<InsertA2aServer> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.endpoint !== undefined) updateData.endpoint = input.endpoint;
      if (input.authentication !== undefined) updateData.authentication = input.authentication;
      if (input.capabilities !== undefined) updateData.capabilities = input.capabilities;
      if (input.status !== undefined) updateData.status = input.status;

      await db.update(a2aServers).set(updateData).where(eq(a2aServers.id, input.id));

      return { success: true };
    }),

  /**
   * Delete an A2A server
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
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      await db.delete(a2aServers).where(eq(a2aServers.id, input.id));

      return { success: true };
    }),

  /**
   * Test A2A server connection
   */
  testConnection: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const a2a = await db
        .select()
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!a2a[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      try {
        // Simple health check - try to fetch the endpoint
        const response = await fetch(a2a[0].endpoint, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const isHealthy = response.ok;

        // Update last health check time
        await db.update(a2aServers).set({ lastHealthCheck: new Date() }).where(eq(a2aServers.id, input.id));

        return {
          success: isHealthy,
          message: isHealthy ? "A2A server is reachable" : "A2A server returned an error",
          statusCode: response.status,
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || "Failed to connect to A2A server",
        };
      }
    }),

  /**
   * Discover A2A agent capabilities
   */
  discover: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const a2a = await db
        .select()
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!a2a[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      try {
        // Try to discover agent capabilities via A2A protocol
        const response = await fetch(`${a2a[0].endpoint}/capabilities`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const capabilities = await response.json();

        // Update capabilities in database
        await db.update(a2aServers).set({ capabilities: capabilities.capabilities || [] }).where(eq(a2aServers.id, input.id));

        return {
          success: true,
          capabilities,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to discover A2A agent capabilities",
        });
      }
    }),

  /**
   * Send message to A2A agent
   */
  sendMessage: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        message: z.string().min(1),
        context: z.any().optional(),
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

      const a2a = await db
        .select()
        .from(a2aServers)
        .where(and(eq(a2aServers.id, input.id), eq(a2aServers.userId, ctx.user.id)))
        .limit(1);

      if (!a2a[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "A2A server not found",
        });
      }

      try {
        // Send message to A2A agent
        const response = await fetch(`${a2a[0].endpoint}/message`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: input.message,
            context: input.context,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();

        return {
          success: true,
          response: result,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to send message to A2A agent",
        });
      }
    }),
});
