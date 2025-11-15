import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import {
  budgetAlerts,
  budgetAlertTriggers,
  agentCosts,
  type InsertBudgetAlert,
  type InsertBudgetAlertTrigger,
} from "../../drizzle/schema";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";

export const budgetRouter = router({
  /**
   * Create a budget alert
   */
  create: protectedProcedure
    .input(
      z.object({
        agentId: z.number().optional(),
        name: z.string().min(1),
        threshold: z.number().positive(), // In USD
        period: z.enum(["daily", "weekly", "monthly"]),
        notifyEmail: z.boolean().default(true),
        notifyInApp: z.boolean().default(true),
        pauseAgent: z.boolean().default(false),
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

      // Convert USD to microdollars
      const thresholdMicrodollars = Math.round(input.threshold * 1000000);

      const alert: InsertBudgetAlert = {
        userId: ctx.user.id,
        agentId: input.agentId,
        name: input.name,
        threshold: thresholdMicrodollars,
        period: input.period,
        notifyEmail: input.notifyEmail,
        notifyInApp: input.notifyInApp,
        pauseAgent: input.pauseAgent,
        enabled: true,
      };

      await db.insert(budgetAlerts).values(alert);

      return { success: true };
    }),

  /**
   * List budget alerts
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    const alerts = await db
      .select()
      .from(budgetAlerts)
      .where(eq(budgetAlerts.userId, ctx.user.id))
      .orderBy(desc(budgetAlerts.createdAt));

    return alerts.map(alert => ({
      ...alert,
      threshold: alert.threshold / 1000000, // Convert to USD
    }));
  }),

  /**
   * Update budget alert
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        threshold: z.number().positive().optional(),
        enabled: z.boolean().optional(),
        notifyEmail: z.boolean().optional(),
        notifyInApp: z.boolean().optional(),
        pauseAgent: z.boolean().optional(),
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

      const updateData: any = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.threshold !== undefined) {
        updateData.threshold = Math.round(input.threshold * 1000000);
      }
      if (input.enabled !== undefined) updateData.enabled = input.enabled;
      if (input.notifyEmail !== undefined) updateData.notifyEmail = input.notifyEmail;
      if (input.notifyInApp !== undefined) updateData.notifyInApp = input.notifyInApp;
      if (input.pauseAgent !== undefined) updateData.pauseAgent = input.pauseAgent;

      await db
        .update(budgetAlerts)
        .set(updateData)
        .where(
          and(
            eq(budgetAlerts.id, input.id),
            eq(budgetAlerts.userId, ctx.user.id)
          )
        );

      return { success: true };
    }),

  /**
   * Delete budget alert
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

      await db
        .delete(budgetAlerts)
        .where(
          and(
            eq(budgetAlerts.id, input.id),
            eq(budgetAlerts.userId, ctx.user.id)
          )
        );

      return { success: true };
    }),

  /**
   * Get alert triggers (history)
   */
  getTriggers: protectedProcedure
    .input(
      z.object({
        alertId: z.number().optional(),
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

      const conditions = [eq(budgetAlertTriggers.userId, ctx.user.id)];
      
      if (input.alertId) {
        conditions.push(eq(budgetAlertTriggers.alertId, input.alertId));
      }

      const triggers = await db
        .select()
        .from(budgetAlertTriggers)
        .where(and(...conditions))
        .orderBy(desc(budgetAlertTriggers.createdAt))
        .limit(input.limit);

      return triggers.map(trigger => ({
        ...trigger,
        threshold: trigger.threshold / 1000000,
        actualCost: trigger.actualCost / 1000000,
      }));
    }),

  /**
   * Check budget alerts (called periodically)
   */
  checkAlerts: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    // Get all enabled alerts for user
    const alerts = await db
      .select()
      .from(budgetAlerts)
      .where(
        and(
          eq(budgetAlerts.userId, ctx.user.id),
          eq(budgetAlerts.enabled, true)
        )
      );

    const triggeredAlerts = [];

    for (const alert of alerts) {
      // Calculate period dates
      const now = new Date();
      let periodStart = new Date();
      
      switch (alert.period) {
        case "daily":
          periodStart.setHours(0, 0, 0, 0);
          break;
        case "weekly":
          periodStart.setDate(now.getDate() - now.getDay());
          periodStart.setHours(0, 0, 0, 0);
          break;
        case "monthly":
          periodStart.setDate(1);
          periodStart.setHours(0, 0, 0, 0);
          break;
      }

      // Get costs for period
      const conditions = [
        eq(agentCosts.userId, ctx.user.id),
        gte(agentCosts.createdAt, periodStart),
      ];

      if (alert.agentId) {
        conditions.push(eq(agentCosts.agentId, alert.agentId));
      }

      const costsResult = await db
        .select({ total: sql<number>`SUM(${agentCosts.totalCostUsd})` })
        .from(agentCosts)
        .where(and(...conditions));

      const totalCost = costsResult[0]?.total || 0;

      // Check if threshold exceeded
      if (totalCost >= alert.threshold) {
        // Check if already triggered in this period
        const existingTrigger = await db
          .select()
          .from(budgetAlertTriggers)
          .where(
            and(
              eq(budgetAlertTriggers.alertId, alert.id),
              gte(budgetAlertTriggers.createdAt, periodStart)
            )
          )
          .limit(1);

        if (existingTrigger.length === 0) {
          // Create trigger
          const trigger: InsertBudgetAlertTrigger = {
            alertId: alert.id,
            agentId: alert.agentId,
            userId: ctx.user.id,
            threshold: alert.threshold,
            actualCost: totalCost,
            period: alert.period,
            periodStart,
            periodEnd: now,
            notificationSent: false,
            agentPaused: false,
            acknowledged: false,
          };

          await db.insert(budgetAlertTriggers).values(trigger);

          // Update last triggered
          await db
            .update(budgetAlerts)
            .set({ lastTriggered: now })
            .where(eq(budgetAlerts.id, alert.id));

          triggeredAlerts.push({
            alertId: alert.id,
            alertName: alert.name,
            threshold: alert.threshold / 1000000,
            actualCost: totalCost / 1000000,
            agentId: alert.agentId,
          });
        }
      }
    }

    return {
      checked: alerts.length,
      triggered: triggeredAlerts.length,
      alerts: triggeredAlerts,
    };
  }),

  /**
   * Acknowledge alert trigger
   */
  acknowledgeTrigger: protectedProcedure
    .input(z.object({ triggerId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      await db
        .update(budgetAlertTriggers)
        .set({
          acknowledged: true,
          acknowledgedAt: new Date(),
        })
        .where(
          and(
            eq(budgetAlertTriggers.id, input.triggerId),
            eq(budgetAlertTriggers.userId, ctx.user.id)
          )
        );

      return { success: true };
    }),
});
