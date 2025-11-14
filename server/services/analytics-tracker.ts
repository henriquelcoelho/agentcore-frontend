/**
 * Analytics Tracker - Automatic tracking of agent interactions and costs
 */

import { getDb } from "../db";
import {
  agentInteractions,
  agentCosts,
  tokenUsage,
  agentErrors,
  type InsertAgentInteraction,
  type InsertAgentCost,
  type InsertTokenUsage,
  type InsertAgentError,
} from "../../drizzle/schema";

// Pricing table for AWS Bedrock models (per 1M tokens)
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  // Claude 3.5 Sonnet v2
  "anthropic.claude-3-5-sonnet-20241022-v2:0": {
    input: 3.00,
    output: 15.00,
  },
  // Claude 3.5 Sonnet
  "anthropic.claude-3-5-sonnet-20240620-v1:0": {
    input: 3.00,
    output: 15.00,
  },
  // Claude 3 Haiku
  "anthropic.claude-3-haiku-20240307-v1:0": {
    input: 0.25,
    output: 1.25,
  },
  // Claude 3 Opus
  "anthropic.claude-3-opus-20240229-v1:0": {
    input: 15.00,
    output: 75.00,
  },
  // Titan Embeddings
  "amazon.titan-embed-text-v1": {
    input: 0.10,
    output: 0,
  },
  // Default pricing
  "default": {
    input: 1.00,
    output: 3.00,
  },
};

/**
 * Calculate cost in microdollars (1/1000000 USD)
 */
function calculateCost(tokens: number, pricePerMillion: number): number {
  return Math.round((tokens / 1000000) * pricePerMillion * 1000000);
}

/**
 * Get pricing for a model
 */
function getModelPricing(modelId: string) {
  return MODEL_PRICING[modelId] || MODEL_PRICING["default"];
}

export interface TrackInteractionParams {
  agentId: number;
  userId: number;
  sessionId?: string;
  inputText: string;
  outputText: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  status: "success" | "error" | "timeout";
  errorMessage?: string;
  modelId: string;
  framework?: string;
  metadata?: any;
}

/**
 * Track an agent interaction with automatic cost calculation
 */
export async function trackInteraction(params: TrackInteractionParams): Promise<number> {
  const db = await getDb();
  if (!db) {
    console.error("[Analytics] Database not available");
    return -1;
  }

  try {
    const totalTokens = params.inputTokens + params.outputTokens;

    // Insert interaction record
    const interaction: InsertAgentInteraction = {
      agentId: params.agentId,
      userId: params.userId,
      sessionId: params.sessionId,
      inputText: params.inputText,
      outputText: params.outputText,
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
      totalTokens,
      latencyMs: params.latencyMs,
      status: params.status,
      errorMessage: params.errorMessage,
      modelId: params.modelId,
      framework: params.framework,
      metadata: params.metadata,
    };

    const result = await db.insert(agentInteractions).values(interaction);
    const interactionId = Number((result as any).insertId);

    // Calculate and track costs
    if (params.status === "success") {
      const pricing = getModelPricing(params.modelId);
      const inputCostUsd = calculateCost(params.inputTokens, pricing.input);
      const outputCostUsd = calculateCost(params.outputTokens, pricing.output);
      const totalCostUsd = inputCostUsd + outputCostUsd;

      const cost: InsertAgentCost = {
        agentId: params.agentId,
        interactionId,
        userId: params.userId,
        costType: "inference",
        inputTokens: params.inputTokens,
        outputTokens: params.outputTokens,
        totalTokens,
        inputCostUsd,
        outputCostUsd,
        totalCostUsd,
        modelId: params.modelId,
        pricingTier: "standard",
      };

      await db.insert(agentCosts).values(cost);

      // Track token usage
      const tokenUsageRecord: InsertTokenUsage = {
        agentId: params.agentId,
        interactionId,
        userId: params.userId,
        modelId: params.modelId,
        operationType: "chat",
        inputTokens: params.inputTokens,
        outputTokens: params.outputTokens,
        totalTokens,
        cachedTokens: 0,
      };

      await db.insert(tokenUsage).values(tokenUsageRecord);
    }

    return interactionId;
  } catch (error) {
    console.error("[Analytics] Failed to track interaction:", error);
    return -1;
  }
}

export interface TrackErrorParams {
  agentId: number;
  userId: number;
  interactionId?: number;
  errorType: string;
  errorCode?: string;
  errorMessage: string;
  stackTrace?: string;
  requestPayload?: any;
  responsePayload?: any;
  severity: "low" | "medium" | "high" | "critical";
}

/**
 * Track an agent error
 */
export async function trackError(params: TrackErrorParams): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.error("[Analytics] Database not available");
    return;
  }

  try {
    const error: InsertAgentError = {
      agentId: params.agentId,
      interactionId: params.interactionId,
      userId: params.userId,
      errorType: params.errorType,
      errorCode: params.errorCode,
      errorMessage: params.errorMessage,
      stackTrace: params.stackTrace,
      requestPayload: params.requestPayload,
      responsePayload: params.responsePayload,
      severity: params.severity,
      resolved: false,
    };

    await db.insert(agentErrors).values(error);
  } catch (error) {
    console.error("[Analytics] Failed to track error:", error);
  }
}

/**
 * Track RAG retrieval cost
 */
export async function trackRetrievalCost(
  agentId: number,
  userId: number,
  knowledgeBaseId: string,
  documentsRetrieved: number,
  embeddingTokens: number
): Promise<void> {
  const db = await getDb();
  if (!db) {
    return;
  }

  try {
    const pricing = getModelPricing("amazon.titan-embed-text-v1");
    const costUsd = calculateCost(embeddingTokens, pricing.input);

    const cost: InsertAgentCost = {
      agentId,
      userId,
      costType: "retrieval",
      inputTokens: embeddingTokens,
      outputTokens: 0,
      totalTokens: embeddingTokens,
      inputCostUsd: costUsd,
      outputCostUsd: 0,
      totalCostUsd: costUsd,
      modelId: "amazon.titan-embed-text-v1",
      pricingTier: "standard",
      metadata: {
        knowledgeBaseId,
        documentsRetrieved,
      },
    };

    await db.insert(agentCosts).values(cost);
  } catch (error) {
    console.error("[Analytics] Failed to track retrieval cost:", error);
  }
}
