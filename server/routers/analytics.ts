import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  agentInteractions,
  agentFeedback,
  npsScores,
  agentCosts,
  agentMetrics,
  agentErrors,
  tokenUsage,
  type InsertAgentInteraction,
  type InsertAgentFeedback,
  type InsertNpsScore,
  type InsertAgentCost,
  type InsertAgentError,
  type InsertTokenUsage,
} from "../../drizzle/schema";
import { eq, and, gte, lte, desc, sql, count } from "drizzle-orm";

export const analyticsRouter = router({
  /**
   * Get dashboard overview metrics
   */
  getDashboard: protectedProcedure
    .input(
      z.object({
        period: z.enum(["today", "week", "month", "all"]).default("week"),
        agentId: z.number().optional(),
        framework: z.string().optional(),
        status: z.enum(["success", "error"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      // Calculate date range
      const now = new Date();
      let startDate = new Date();
      
      switch (input.period) {
        case "today":
          startDate.setHours(0, 0, 0, 0);
          break;
        case "week":
          startDate.setDate(now.getDate() - 7);
          break;
        case "month":
          startDate.setMonth(now.getMonth() - 1);
          break;
        case "all":
          startDate = new Date(0);
          break;
      }

      // Build filter conditions
      const baseConditions = [
        eq(agentInteractions.userId, ctx.user.id),
        gte(agentInteractions.createdAt, startDate),
      ];

      if (input.agentId) {
        baseConditions.push(eq(agentInteractions.agentId, input.agentId));
      }

      if (input.status) {
        baseConditions.push(eq(agentInteractions.status, input.status));
      }

      // Total interactions
      const totalInteractionsResult = await db
        .select({ count: count() })
        .from(agentInteractions)
        .where(and(...baseConditions));

      const totalInteractions = totalInteractionsResult[0]?.count || 0;

      // Success rate
      const successfulResult = await db
        .select({ count: count() })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.userId, ctx.user.id),
            eq(agentInteractions.status, "success"),
            gte(agentInteractions.createdAt, startDate)
          )
        );

      const successfulInteractions = successfulResult[0]?.count || 0;
      const successRate = totalInteractions > 0 
        ? (successfulInteractions / totalInteractions) * 100 
        : 0;

      // Total cost
      const totalCostResult = await db
        .select({ sum: sql<number>`SUM(${agentCosts.totalCostUsd})` })
        .from(agentCosts)
        .where(
          and(
            eq(agentCosts.userId, ctx.user.id),
            gte(agentCosts.createdAt, startDate)
          )
        );

      const totalCostMicrodollars = totalCostResult[0]?.sum || 0;
      const totalCostUsd = totalCostMicrodollars / 1000000;

      // Average latency
      const avgLatencyResult = await db
        .select({ avg: sql<number>`AVG(${agentInteractions.latencyMs})` })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.userId, ctx.user.id),
            gte(agentInteractions.createdAt, startDate)
          )
        );

      const avgLatency = avgLatencyResult[0]?.avg || 0;

      // Average NPS
      const npsResult = await db
        .select({
          promoters: sql<number>`SUM(CASE WHEN ${npsScores.category} = 'promoter' THEN 1 ELSE 0 END)`,
          detractors: sql<number>`SUM(CASE WHEN ${npsScores.category} = 'detractor' THEN 1 ELSE 0 END)`,
          total: count(),
        })
        .from(npsScores)
        .where(
          and(
            eq(npsScores.userId, ctx.user.id),
            gte(npsScores.createdAt, startDate)
          )
        );

      const npsData = npsResult[0];
      const npsScore = npsData && npsData.total > 0
        ? ((npsData.promoters - npsData.detractors) / npsData.total) * 100
        : 0;

      // Total tokens
      const totalTokensResult = await db
        .select({ sum: sql<number>`SUM(${agentInteractions.totalTokens})` })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.userId, ctx.user.id),
            gte(agentInteractions.createdAt, startDate)
          )
        );

      const totalTokens = totalTokensResult[0]?.sum || 0;

      return {
        totalInteractions,
        successRate: Math.round(successRate * 100) / 100,
        totalCostUsd: Math.round(totalCostUsd * 100) / 100,
        avgLatencyMs: Math.round(avgLatency),
        npsScore: Math.round(npsScore * 100) / 100,
        totalTokens,
      };
    }),

  /**
   * Get interactions for a specific agent
   */
  getAgentInteractions: protectedProcedure
    .input(
      z.object({
        agentId: z.number(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const interactions = await db
        .select()
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.agentId, input.agentId),
            eq(agentInteractions.userId, ctx.user.id)
          )
        )
        .orderBy(desc(agentInteractions.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return interactions;
    }),

  /**
   * Submit feedback for an interaction
   */
  submitFeedback: protectedProcedure
    .input(
      z.object({
        interactionId: z.number(),
        agentId: z.number(),
        rating: z.number().min(1).max(5),
        feedbackType: z.enum(["helpful", "not_helpful", "incorrect", "offensive", "other"]).optional(),
        comment: z.string().optional(),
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

      const feedback: InsertAgentFeedback = {
        interactionId: input.interactionId,
        agentId: input.agentId,
        userId: ctx.user.id,
        rating: input.rating,
        feedbackType: input.feedbackType,
        comment: input.comment,
      };

      await db.insert(agentFeedback).values(feedback);

      return { success: true };
    }),

  /**
   * Submit NPS score
   */
  submitNPS: protectedProcedure
    .input(
      z.object({
        agentId: z.number(),
        score: z.number().min(0).max(10),
        comment: z.string().optional(),
        context: z.string().optional(),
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

      // Calculate category
      let category: "detractor" | "passive" | "promoter";
      if (input.score <= 6) {
        category = "detractor";
      } else if (input.score <= 8) {
        category = "passive";
      } else {
        category = "promoter";
      }

      const nps: InsertNpsScore = {
        agentId: input.agentId,
        userId: ctx.user.id,
        score: input.score,
        category,
        comment: input.comment,
        context: input.context,
      };

      await db.insert(npsScores).values(nps);

      return { success: true, category };
    }),

  /**
   * Get cost breakdown by agent
   */
  getCostsByAgent: protectedProcedure
    .input(
      z.object({
        period: z.enum(["today", "week", "month", "all"]).default("week"),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const now = new Date();
      let startDate = new Date();
      
      switch (input.period) {
        case "today":
          startDate.setHours(0, 0, 0, 0);
          break;
        case "week":
          startDate.setDate(now.getDate() - 7);
          break;
        case "month":
          startDate.setMonth(now.getMonth() - 1);
          break;
        case "all":
          startDate = new Date(0);
          break;
      }

      const costs = await db
        .select({
          agentId: agentCosts.agentId,
          totalCost: sql<number>`SUM(${agentCosts.totalCostUsd})`,
          totalTokens: sql<number>`SUM(${agentCosts.totalTokens})`,
          interactions: count(),
        })
        .from(agentCosts)
        .where(
          and(
            eq(agentCosts.userId, ctx.user.id),
            gte(agentCosts.createdAt, startDate)
          )
        )
        .groupBy(agentCosts.agentId);

      return costs.map(cost => ({
        agentId: cost.agentId,
        totalCostUsd: (cost.totalCost || 0) / 1000000,
        totalTokens: cost.totalTokens || 0,
        interactions: cost.interactions,
      }));
    }),

  /**
   * Get errors for an agent
   */
  getAgentErrors: protectedProcedure
    .input(
      z.object({
        agentId: z.number(),
        limit: z.number().default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const errors = await db
        .select()
        .from(agentErrors)
        .where(
          and(
            eq(agentErrors.agentId, input.agentId),
            eq(agentErrors.userId, ctx.user.id)
          )
        )
        .orderBy(desc(agentErrors.createdAt))
        .limit(input.limit);

      return errors;
    }),

  /**
   * Get performance metrics over time
   */
  getPerformanceMetrics: protectedProcedure
    .input(
      z.object({
        agentId: z.number().optional(),
        periodType: z.enum(["hourly", "daily", "weekly", "monthly"]).default("daily"),
        limit: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const conditions = [eq(agentMetrics.periodType, input.periodType)];
      
      if (input.agentId) {
        conditions.push(eq(agentMetrics.agentId, input.agentId));
      }

      const metrics = await db
        .select()
        .from(agentMetrics)
        .where(and(...conditions))
        .orderBy(desc(agentMetrics.periodStart))
        .limit(input.limit);

      return metrics.map(metric => ({
        ...metric,
        totalCostUsd: (metric.totalCostUsd || 0) / 1000000,
        avgRating: (metric.avgRating || 0) / 100,
        npsScore: (metric.npsScore || 0) / 100,
      }));
    }),

  /**
   * Get cost trends over time
   */
  getCostTrends: protectedProcedure
    .input(
      z.object({
        agentId: z.number().optional(),
        days: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const conditions = [
        eq(agentCosts.userId, ctx.user.id),
        gte(agentCosts.createdAt, startDate),
      ];

      if (input.agentId) {
        conditions.push(eq(agentCosts.agentId, input.agentId));
      }

      const costs = await db
        .select({
          date: sql<string>`DATE(${agentCosts.createdAt})`,
          totalCost: sql<number>`SUM(${agentCosts.totalCostUsd})`,
          totalTokens: sql<number>`SUM(${agentCosts.totalTokens})`,
          interactions: count(),
        })
        .from(agentCosts)
        .where(and(...conditions))
        .groupBy(sql`DATE(${agentCosts.createdAt})`)
        .orderBy(sql`DATE(${agentCosts.createdAt})`);

      return costs.map(cost => ({
        date: cost.date,
        totalCostUsd: (cost.totalCost || 0) / 1000000,
        totalTokens: cost.totalTokens || 0,
        interactions: cost.interactions,
      }));
    }),

  /**
   * Get latency trends over time
   */
  getLatencyTrends: protectedProcedure
    .input(
      z.object({
        agentId: z.number().optional(),
        days: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const conditions = [
        eq(agentInteractions.userId, ctx.user.id),
        gte(agentInteractions.createdAt, startDate),
      ];

      if (input.agentId) {
        conditions.push(eq(agentInteractions.agentId, input.agentId));
      }

      const latencies = await db
        .select({
          date: sql<string>`DATE(${agentInteractions.createdAt})`,
          avgLatency: sql<number>`AVG(${agentInteractions.latencyMs})`,
          minLatency: sql<number>`MIN(${agentInteractions.latencyMs})`,
          maxLatency: sql<number>`MAX(${agentInteractions.latencyMs})`,
          interactions: count(),
        })
        .from(agentInteractions)
        .where(and(...conditions))
        .groupBy(sql`DATE(${agentInteractions.createdAt})`)
        .orderBy(sql`DATE(${agentInteractions.createdAt})`);

      return latencies.map(latency => ({
        date: latency.date,
        avgLatency: Math.round(latency.avgLatency || 0),
        minLatency: latency.minLatency || 0,
        maxLatency: latency.maxLatency || 0,
        interactions: latency.interactions,
      }));
    }),

  /**
   * Get interaction volume trends
   */
  getInteractionTrends: protectedProcedure
    .input(
      z.object({
        agentId: z.number().optional(),
        days: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const conditions = [
        eq(agentInteractions.userId, ctx.user.id),
        gte(agentInteractions.createdAt, startDate),
      ];

      if (input.agentId) {
        conditions.push(eq(agentInteractions.agentId, input.agentId));
      }

      const interactions = await db
        .select({
          date: sql<string>`DATE(${agentInteractions.createdAt})`,
          total: count(),
          successful: sql<number>`SUM(CASE WHEN ${agentInteractions.status} = 'success' THEN 1 ELSE 0 END)`,
          failed: sql<number>`SUM(CASE WHEN ${agentInteractions.status} = 'error' THEN 1 ELSE 0 END)`,
        })
        .from(agentInteractions)
        .where(and(...conditions))
        .groupBy(sql`DATE(${agentInteractions.createdAt})`)
        .orderBy(sql`DATE(${agentInteractions.createdAt})`);

      return interactions.map(interaction => ({
        date: interaction.date,
        total: interaction.total,
        successful: interaction.successful || 0,
        failed: interaction.failed || 0,
      }));
    }),

  /**
   * Export analytics data as CSV
   */
  exportCSV: protectedProcedure
    .input(
      z.object({
        type: z.enum(["dashboard", "trends", "agent"]),
        period: z.enum(["today", "week", "month", "all"]).optional(),
        agentId: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const { generateCSV, formatDashboardForExport, formatTrendsForExport, formatAgentDataForExport } = await import("../services/report-exporter");

      let csvContent = "";

      if (input.type === "dashboard") {
        const period = input.period || "month";
        
        // Get dashboard data (reuse existing logic)
        const startDate = new Date();
        if (period === "today") startDate.setHours(0, 0, 0, 0);
        else if (period === "week") startDate.setDate(startDate.getDate() - 7);
        else if (period === "month") startDate.setMonth(startDate.getMonth() - 1);
        else startDate.setFullYear(2000);

        const conditions = [
          eq(agentInteractions.userId, ctx.user.id),
          gte(agentInteractions.createdAt, startDate),
        ];

        const interactions = await db
          .select()
          .from(agentInteractions)
          .where(and(...conditions));

        const totalInteractions = interactions.length;
        const successfulInteractions = interactions.filter(i => i.status === "success").length;
        const totalLatency = interactions.reduce((sum, i) => sum + (i.latencyMs || 0), 0);
        const avgLatency = totalInteractions > 0 ? Math.round(totalLatency / totalInteractions) : 0;
        const successRate = totalInteractions > 0 ? Math.round((successfulInteractions / totalInteractions) * 100) : 0;

        const costConditions = [
          eq(agentCosts.userId, ctx.user.id),
          gte(agentCosts.createdAt, startDate),
        ];

        const costsResult = await db
          .select({ total: sql<number>`SUM(${agentCosts.totalCostUsd})` })
          .from(agentCosts)
          .where(and(...costConditions));

        const totalCost = (costsResult[0]?.total || 0) / 1000000;

        const costsByAgent = await db
          .select({
            agentId: agentCosts.agentId,
            totalCostUsd: sql<number>`SUM(${agentCosts.totalCostUsd})`,
            totalTokens: sql<number>`SUM(${agentCosts.totalTokens})`,
            interactions: count(),
          })
          .from(agentCosts)
          .where(and(...costConditions))
          .groupBy(agentCosts.agentId);

        const dashboard = {
          totalInteractions,
          totalCost,
          avgLatency,
          successRate,
          avgNps: 0,
        };

        const formattedCosts = costsByAgent.map(c => ({
          ...c,
          totalCostUsd: c.totalCostUsd / 1000000,
        }));

        const exportData = formatDashboardForExport(dashboard, formattedCosts, period);
        csvContent = generateCSV(exportData);
      }

      return {
        csv: csvContent,
        filename: `analytics_${input.type}_${new Date().toISOString().split('T')[0]}.csv`,
      };
    }),

  /**
   * Get detailed metrics for a specific agent
   */
  getAgentMetrics: protectedProcedure
    .input(
      z.object({
        agentId: z.number(),
        days: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      // Get interactions
      const interactions = await db
        .select()
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.agentId, input.agentId),
            eq(agentInteractions.userId, ctx.user.id),
            gte(agentInteractions.createdAt, startDate)
          )
        )
        .orderBy(desc(agentInteractions.createdAt))
        .limit(100);

      const totalInteractions = interactions.length;
      const successfulInteractions = interactions.filter(i => i.status === "success").length;
      const failedInteractions = interactions.filter(i => i.status === "error").length;
      const totalLatency = interactions.reduce((sum, i) => sum + (i.latencyMs || 0), 0);
      const avgLatency = totalInteractions > 0 ? Math.round(totalLatency / totalInteractions) : 0;
      const successRate = totalInteractions > 0 ? Math.round((successfulInteractions / totalInteractions) * 100) : 0;

      // Get costs
      const costsResult = await db
        .select({ total: sql<number>`SUM(${agentCosts.totalCostUsd})` })
        .from(agentCosts)
        .where(
          and(
            eq(agentCosts.agentId, input.agentId),
            eq(agentCosts.userId, ctx.user.id),
            gte(agentCosts.createdAt, startDate)
          )
        );

      const totalCost = (costsResult[0]?.total || 0) / 1000000;
      const avgCostPerInteraction = totalInteractions > 0 ? totalCost / totalInteractions : 0;

      // Get feedback
      const feedbackResult = await db
        .select({
          avgRating: sql<number>`AVG(${agentFeedback.rating})`,
          totalFeedback: count(),
        })
        .from(agentFeedback)
        .where(
          and(
            eq(agentFeedback.agentId, input.agentId),
            eq(agentFeedback.userId, ctx.user.id),
            gte(agentFeedback.createdAt, startDate)
          )
        );

      const avgRating = feedbackResult[0]?.avgRating || 0;
      const totalFeedback = feedbackResult[0]?.totalFeedback || 0;

      // Get NPS
      const npsResult = await db
        .select({ avgNps: sql<number>`AVG(${npsScores.score})` })
        .from(npsScores)
        .where(
          and(
            eq(npsScores.agentId, input.agentId),
            eq(npsScores.userId, ctx.user.id),
            gte(npsScores.createdAt, startDate)
          )
        );

      const avgNps = npsResult[0]?.avgNps || 0;

      return {
        agentId: input.agentId,
        period: input.days,
        totalInteractions,
        successfulInteractions,
        failedInteractions,
        successRate,
        avgLatency,
        totalCost,
        avgCostPerInteraction,
        avgRating,
        totalFeedback,
        avgNps,
        recentInteractions: interactions.slice(0, 10).map(i => ({
          id: i.id,
          status: i.status,
          latencyMs: i.latencyMs,
          createdAt: i.createdAt,
        })),
      };
    }),

  /**
   * Compare multiple agents
   */
  compareAgents: protectedProcedure
    .input(
      z.object({
        agentIds: z.array(z.number()).max(5),
        days: z.number().default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const comparisons = [];

      for (const agentId of input.agentIds) {
        const interactions = await db
          .select()
          .from(agentInteractions)
          .where(
            and(
              eq(agentInteractions.agentId, agentId),
              eq(agentInteractions.userId, ctx.user.id),
              gte(agentInteractions.createdAt, startDate)
            )
          );

        const totalInteractions = interactions.length;
        const successfulInteractions = interactions.filter(i => i.status === "success").length;
        const totalLatency = interactions.reduce((sum, i) => sum + (i.latencyMs || 0), 0);
        const avgLatency = totalInteractions > 0 ? Math.round(totalLatency / totalInteractions) : 0;
        const successRate = totalInteractions > 0 ? Math.round((successfulInteractions / totalInteractions) * 100) : 0;

        const costsResult = await db
          .select({ total: sql<number>`SUM(${agentCosts.totalCostUsd})` })
          .from(agentCosts)
          .where(
            and(
              eq(agentCosts.agentId, agentId),
              eq(agentCosts.userId, ctx.user.id),
              gte(agentCosts.createdAt, startDate)
            )
          );

        const totalCost = (costsResult[0]?.total || 0) / 1000000;

        comparisons.push({
          agentId,
          totalInteractions,
          successRate,
          avgLatency,
          totalCost,
        });
      }

      return comparisons;
    }),
});
