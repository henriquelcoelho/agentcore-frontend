import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { mcpServers, type InsertMcpServer } from "../../drizzle/schema";
import { getUserMcpServers } from "../db";
import { eq, and } from "drizzle-orm";

export const mcpRouter = router({
  /**
   * List all MCP servers for the current user
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserMcpServers(ctx.user.id);
  }),

  /**
   * Get a specific MCP server by ID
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
        .from(mcpServers)
        .where(and(eq(mcpServers.id, input.id), eq(mcpServers.userId, ctx.user.id)))
        .limit(1);

      if (!result[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "MCP server not found",
        });
      }

      return result[0];
    }),

  /**
   * Create a new MCP server
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        endpoint: z.string().url(),
        protocol: z.string().default("mcp"),
        authentication: z.any().optional(),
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

      const newMcp: InsertMcpServer = {
        userId: ctx.user.id,
        name: input.name,
        description: input.description,
        endpoint: input.endpoint,
        protocol: input.protocol,
        authentication: input.authentication,
        status: "active",
      };

      const result = await db.insert(mcpServers).values(newMcp);
      const mcpId = Number((result as any).insertId);

      return {
        id: mcpId,
        ...newMcp,
      };
    }),

  /**
   * Update an MCP server
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        endpoint: z.string().url().optional(),
        authentication: z.any().optional(),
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
        .from(mcpServers)
        .where(and(eq(mcpServers.id, input.id), eq(mcpServers.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "MCP server not found",
        });
      }

      const updateData: Partial<InsertMcpServer> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.endpoint !== undefined) updateData.endpoint = input.endpoint;
      if (input.authentication !== undefined) updateData.authentication = input.authentication;
      if (input.status !== undefined) updateData.status = input.status;

      await db.update(mcpServers).set(updateData).where(eq(mcpServers.id, input.id));

      return { success: true };
    }),

  /**
   * Delete an MCP server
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
        .from(mcpServers)
        .where(and(eq(mcpServers.id, input.id), eq(mcpServers.userId, ctx.user.id)))
        .limit(1);

      if (!existing[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "MCP server not found",
        });
      }

      await db.delete(mcpServers).where(eq(mcpServers.id, input.id));

      return { success: true };
    }),

  /**
   * Test MCP server connection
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

      const mcp = await db
        .select()
        .from(mcpServers)
        .where(and(eq(mcpServers.id, input.id), eq(mcpServers.userId, ctx.user.id)))
        .limit(1);

      if (!mcp[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "MCP server not found",
        });
      }

      try {
        // Simple health check - try to fetch the endpoint
        const response = await fetch(mcp[0].endpoint, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const isHealthy = response.ok;

        // Update last health check time
        await db.update(mcpServers).set({ lastHealthCheck: new Date() }).where(eq(mcpServers.id, input.id));

        return {
          success: isHealthy,
          message: isHealthy ? "MCP server is reachable" : "MCP server returned an error",
          statusCode: response.status,
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || "Failed to connect to MCP server",
        };
      }
    }),

  /**
   * Inspect MCP server capabilities
   */
  inspect: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const mcp = await db
        .select()
        .from(mcpServers)
        .where(and(eq(mcpServers.id, input.id), eq(mcpServers.userId, ctx.user.id)))
        .limit(1);

      if (!mcp[0]) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "MCP server not found",
        });
      }

      try {
        // Try to get MCP server capabilities
        const response = await fetch(`${mcp[0].endpoint}/capabilities`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const capabilities = await response.json();

        return {
          success: true,
          capabilities,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to inspect MCP server",
        });
      }
    }),
});
