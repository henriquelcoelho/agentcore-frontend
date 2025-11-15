import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * AWS Credentials - Encrypted storage of user AWS credentials
 */
export const awsCredentials = mysqlTable("aws_credentials", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  accessKeyId: varchar("accessKeyId", { length: 255 }).notNull(),
  secretAccessKey: text("secretAccessKey").notNull(), // Encrypted
  region: varchar("region", { length: 50 }).notNull().default("us-east-1"),
  isDefault: boolean("isDefault").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AwsCredential = typeof awsCredentials.$inferSelect;
export type InsertAwsCredential = typeof awsCredentials.$inferInsert;

/**
 * Agents - AgentCore Runtime instances
 */
export const agents = mysqlTable("agents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  credentialId: int("credentialId").notNull(),
  agentRuntimeArn: varchar("agentRuntimeArn", { length: 512 }),
  agentRuntimeId: varchar("agentRuntimeId", { length: 255 }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  modelId: varchar("modelId", { length: 255 }),
  instructions: text("instructions"),
  framework: varchar("framework", { length: 100 }), // strands, langgraph, crewai, etc
  protocol: mysqlEnum("protocol", ["http", "mcp", "a2a"]).default("http").notNull(),
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  version: varchar("version", { length: 50 }),
  configuration: json("configuration"), // Additional config as JSON
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Agent = typeof agents.$inferSelect;
export type InsertAgent = typeof agents.$inferInsert;

/**
 * Agent Endpoints - Deployment endpoints for agents
 */
export const agentEndpoints = mysqlTable("agent_endpoints", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  endpointArn: varchar("endpointArn", { length: 512 }),
  endpointId: varchar("endpointId", { length: 255 }),
  endpointUrl: varchar("endpointUrl", { length: 512 }),
  status: mysqlEnum("status", ["creating", "active", "updating", "failed", "deleting"]).default("creating").notNull(),
  version: varchar("version", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentEndpoint = typeof agentEndpoints.$inferSelect;
export type InsertAgentEndpoint = typeof agentEndpoints.$inferInsert;

/**
 * Knowledge Bases - RAG knowledge bases
 */
export const knowledgeBases = mysqlTable("knowledge_bases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  credentialId: int("credentialId").notNull(),
  knowledgeBaseId: varchar("knowledgeBaseId", { length: 255 }),
  knowledgeBaseArn: varchar("knowledgeBaseArn", { length: 512 }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  embeddingModelArn: varchar("embeddingModelArn", { length: 512 }),
  vectorStoreType: varchar("vectorStoreType", { length: 100 }), // opensearch, pinecone, etc
  vectorStoreConfig: json("vectorStoreConfig"),
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type KnowledgeBase = typeof knowledgeBases.$inferSelect;
export type InsertKnowledgeBase = typeof knowledgeBases.$inferInsert;

/**
 * Data Sources - Sources for knowledge bases
 */
export const dataSources = mysqlTable("data_sources", {
  id: int("id").autoincrement().primaryKey(),
  knowledgeBaseId: int("knowledgeBaseId").notNull(),
  dataSourceId: varchar("dataSourceId", { length: 255 }),
  name: varchar("name", { length: 255 }).notNull(),
  sourceType: varchar("sourceType", { length: 100 }), // s3, web, confluence, etc
  s3BucketName: varchar("s3BucketName", { length: 255 }),
  s3Prefix: varchar("s3Prefix", { length: 512 }),
  configuration: json("configuration"),
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  lastIngestionAt: timestamp("lastIngestionAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DataSource = typeof dataSources.$inferSelect;
export type InsertDataSource = typeof dataSources.$inferInsert;

/**
 * Gateways - AgentCore Gateway instances
 */
export const gateways = mysqlTable("gateways", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  credentialId: int("credentialId").notNull(),
  gatewayId: varchar("gatewayId", { length: 255 }),
  gatewayArn: varchar("gatewayArn", { length: 512 }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Gateway = typeof gateways.$inferSelect;
export type InsertGateway = typeof gateways.$inferInsert;

/**
 * Gateway Targets - Tools/APIs connected to gateways
 */
export const gatewayTargets = mysqlTable("gateway_targets", {
  id: int("id").autoincrement().primaryKey(),
  gatewayId: int("gatewayId").notNull(),
  targetId: varchar("targetId", { length: 255 }),
  name: varchar("name", { length: 255 }).notNull(),
  targetType: mysqlEnum("targetType", ["lambda", "openapi", "smithy", "mcp"]).notNull(),
  configuration: json("configuration"), // Lambda ARN, OpenAPI spec, etc
  authConfig: json("authConfig"), // Authentication configuration
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GatewayTarget = typeof gatewayTargets.$inferSelect;
export type InsertGatewayTarget = typeof gatewayTargets.$inferInsert;

/**
 * MCP Servers - Model Context Protocol servers
 */
export const mcpServers = mysqlTable("mcp_servers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  endpoint: varchar("endpoint", { length: 512 }).notNull(),
  protocol: varchar("protocol", { length: 50 }).default("mcp").notNull(),
  authentication: json("authentication"),
  status: mysqlEnum("status", ["active", "inactive", "failed"]).default("active").notNull(),
  lastHealthCheck: timestamp("lastHealthCheck"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type McpServer = typeof mcpServers.$inferSelect;
export type InsertMcpServer = typeof mcpServers.$inferInsert;

/**
 * A2A Servers - Agent-to-Agent communication servers
 */
export const a2aServers = mysqlTable("a2a_servers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  endpoint: varchar("endpoint", { length: 512 }).notNull(),
  protocol: varchar("protocol", { length: 50 }).default("a2a").notNull(),
  authentication: json("authentication"),
  capabilities: json("capabilities"), // List of agent capabilities
  status: mysqlEnum("status", ["active", "inactive", "failed"]).default("active").notNull(),
  lastHealthCheck: timestamp("lastHealthCheck"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type A2aServer = typeof a2aServers.$inferSelect;
export type InsertA2aServer = typeof a2aServers.$inferInsert;

/**
 * Agent Memory - Memory configurations for agents
 */
export const agentMemory = mysqlTable("agent_memory", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  memoryId: varchar("memoryId", { length: 255 }),
  memoryArn: varchar("memoryArn", { length: 512 }),
  memoryType: mysqlEnum("memoryType", ["short", "long"]).notNull(),
  strategy: varchar("strategy", { length: 100 }), // default, summary, etc
  configuration: json("configuration"),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentMemory = typeof agentMemory.$inferSelect;
export type InsertAgentMemory = typeof agentMemory.$inferInsert;

/**
 * Credential Providers - OAuth2 and API Key providers
 */
export const credentialProviders = mysqlTable("credential_providers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  credentialId: int("credentialId").notNull(),
  providerId: varchar("providerId", { length: 255 }),
  providerArn: varchar("providerArn", { length: 512 }),
  name: varchar("name", { length: 255 }).notNull(),
  providerType: mysqlEnum("providerType", ["oauth2", "apikey"]).notNull(),
  configuration: json("configuration"), // OAuth2 config or API key config
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CredentialProvider = typeof credentialProviders.$inferSelect;
export type InsertCredentialProvider = typeof credentialProviders.$inferInsert;

/**
 * Workload Identities - Identity management for agents
 */
export const workloadIdentities = mysqlTable("workload_identities", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  credentialId: int("credentialId").notNull(),
  identityId: varchar("identityId", { length: 255 }),
  identityArn: varchar("identityArn", { length: 512 }),
  name: varchar("name", { length: 255 }).notNull(),
  identityProvider: varchar("identityProvider", { length: 100 }), // cognito, okta, etc
  configuration: json("configuration"),
  status: mysqlEnum("status", ["creating", "active", "failed", "deleting"]).default("creating").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WorkloadIdentity = typeof workloadIdentities.$inferSelect;
export type InsertWorkloadIdentity = typeof workloadIdentities.$inferInsert;

/**
 * Agent Sessions - Runtime sessions for agents
 */
export const agentSessions = mysqlTable("agent_sessions", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  sessionId: varchar("sessionId", { length: 255 }).notNull(),
  userId: int("userId").notNull(),
  status: mysqlEnum("status", ["active", "completed", "failed"]).default("active").notNull(),
  metadata: json("metadata"),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentSession = typeof agentSessions.$inferSelect;
export type InsertAgentSession = typeof agentSessions.$inferInsert;

/**
 * Execution Logs - Logs and traces of agent executions
 */
export const executionLogs = mysqlTable("execution_logs", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  sessionId: varchar("sessionId", { length: 255 }),
  logType: mysqlEnum("logType", ["info", "error", "trace", "metric"]).notNull(),
  message: text("message"),
  metadata: json("metadata"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type ExecutionLog = typeof executionLogs.$inferSelect;
export type InsertExecutionLog = typeof executionLogs.$inferInsert;

/**
 * ============================================
 * ANALYTICS AND MONITORING TABLES
 * ============================================
 */

/**
 * Agent Interactions - All agent invocations and interactions
 */
export const agentInteractions = mysqlTable("agent_interactions", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  userId: int("userId").notNull(),
  sessionId: varchar("sessionId", { length: 255 }),
  inputText: text("inputText"),
  outputText: text("outputText"),
  inputTokens: int("inputTokens").default(0),
  outputTokens: int("outputTokens").default(0),
  totalTokens: int("totalTokens").default(0),
  latencyMs: int("latencyMs"), // Latency in milliseconds
  status: mysqlEnum("status", ["success", "error", "timeout"]).default("success").notNull(),
  errorMessage: text("errorMessage"),
  modelId: varchar("modelId", { length: 255 }),
  framework: varchar("framework", { length: 100 }),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentInteraction = typeof agentInteractions.$inferSelect;
export type InsertAgentInteraction = typeof agentInteractions.$inferInsert;

/**
 * Agent Feedback - User feedback on interactions
 */
export const agentFeedback = mysqlTable("agent_feedback", {
  id: int("id").autoincrement().primaryKey(),
  interactionId: int("interactionId").notNull(),
  agentId: int("agentId").notNull(),
  userId: int("userId").notNull(),
  rating: int("rating").notNull(), // 1-5 stars
  feedbackType: mysqlEnum("feedbackType", ["helpful", "not_helpful", "incorrect", "offensive", "other"]),
  comment: text("comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentFeedback = typeof agentFeedback.$inferSelect;
export type InsertAgentFeedback = typeof agentFeedback.$inferInsert;

/**
 * NPS Scores - Net Promoter Score tracking
 */
export const npsScores = mysqlTable("nps_scores", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  userId: int("userId").notNull(),
  score: int("score").notNull(), // 0-10
  category: mysqlEnum("category", ["detractor", "passive", "promoter"]).notNull(),
  comment: text("comment"),
  context: varchar("context", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NpsScore = typeof npsScores.$inferSelect;
export type InsertNpsScore = typeof npsScores.$inferInsert;

/**
 * Agent Costs - Cost tracking per agent and interaction
 */
export const agentCosts = mysqlTable("agent_costs", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  interactionId: int("interactionId"),
  userId: int("userId").notNull(),
  costType: mysqlEnum("costType", ["inference", "storage", "retrieval", "embedding", "other"]).notNull(),
  inputTokens: int("inputTokens").default(0),
  outputTokens: int("outputTokens").default(0),
  totalTokens: int("totalTokens").default(0),
  inputCostUsd: int("inputCostUsd").default(0), // Stored as microdollars (1/1000000 USD)
  outputCostUsd: int("outputCostUsd").default(0),
  totalCostUsd: int("totalCostUsd").default(0),
  modelId: varchar("modelId", { length: 255 }),
  pricingTier: varchar("pricingTier", { length: 100 }),
  metadata: json("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AgentCost = typeof agentCosts.$inferSelect;
export type InsertAgentCost = typeof agentCosts.$inferInsert;

/**
 * Agent Metrics - Aggregated performance metrics
 */
export const agentMetrics = mysqlTable("agent_metrics", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  periodStart: timestamp("periodStart").notNull(),
  periodEnd: timestamp("periodEnd").notNull(),
  periodType: mysqlEnum("periodType", ["hourly", "daily", "weekly", "monthly"]).notNull(),
  totalInteractions: int("totalInteractions").default(0),
  successfulInteractions: int("successfulInteractions").default(0),
  failedInteractions: int("failedInteractions").default(0),
  avgLatencyMs: int("avgLatencyMs").default(0),
  p50LatencyMs: int("p50LatencyMs").default(0),
  p95LatencyMs: int("p95LatencyMs").default(0),
  p99LatencyMs: int("p99LatencyMs").default(0),
  totalTokens: int("totalTokens").default(0),
  totalCostUsd: int("totalCostUsd").default(0), // Stored as microdollars
  avgRating: int("avgRating").default(0), // Stored as rating * 100
  npsScore: int("npsScore").default(0), // Stored as NPS * 100
  uniqueUsers: int("uniqueUsers").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentMetric = typeof agentMetrics.$inferSelect;
export type InsertAgentMetric = typeof agentMetrics.$inferInsert;

/**
 * Agent Errors - Detailed error tracking
 */
export const agentErrors = mysqlTable("agent_errors", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  interactionId: int("interactionId"),
  userId: int("userId").notNull(),
  errorType: varchar("errorType", { length: 255 }),
  errorCode: varchar("errorCode", { length: 100 }),
  errorMessage: text("errorMessage"),
  stackTrace: text("stackTrace"),
  requestPayload: json("requestPayload"),
  responsePayload: json("responsePayload"),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
  resolutionNotes: text("resolutionNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
});

export type AgentError = typeof agentErrors.$inferSelect;
export type InsertAgentError = typeof agentErrors.$inferInsert;

/**
 * Token Usage - Detailed token consumption tracking
 */
export const tokenUsage = mysqlTable("token_usage", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  interactionId: int("interactionId").notNull(),
  userId: int("userId").notNull(),
  modelId: varchar("modelId", { length: 255 }).notNull(),
  operationType: mysqlEnum("operationType", ["chat", "embedding", "retrieval", "generation"]).notNull(),
  inputTokens: int("inputTokens").default(0),
  outputTokens: int("outputTokens").default(0),
  totalTokens: int("totalTokens").default(0),
  cachedTokens: int("cachedTokens").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TokenUsage = typeof tokenUsage.$inferSelect;
export type InsertTokenUsage = typeof tokenUsage.$inferInsert;

/**
 * Budget Alerts - Cost monitoring and alerting
 */
export const budgetAlerts = mysqlTable("budget_alerts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  agentId: int("agentId"), // null = applies to all agents
  name: varchar("name", { length: 255 }).notNull(),
  threshold: int("threshold").notNull(), // Threshold in microdollars
  period: mysqlEnum("period", ["daily", "weekly", "monthly"]).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  notifyEmail: boolean("notifyEmail").default(true).notNull(),
  notifyInApp: boolean("notifyInApp").default(true).notNull(),
  pauseAgent: boolean("pauseAgent").default(false).notNull(), // Auto-pause agent when exceeded
  lastTriggered: timestamp("lastTriggered"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BudgetAlert = typeof budgetAlerts.$inferSelect;
export type InsertBudgetAlert = typeof budgetAlerts.$inferInsert;

/**
 * Budget Alert Triggers - History of triggered alerts
 */
export const budgetAlertTriggers = mysqlTable("budget_alert_triggers", {
  id: int("id").autoincrement().primaryKey(),
  alertId: int("alertId").notNull(),
  agentId: int("agentId"),
  userId: int("userId").notNull(),
  threshold: int("threshold").notNull(), // Threshold at trigger time
  actualCost: int("actualCost").notNull(), // Actual cost that triggered alert
  period: mysqlEnum("period", ["daily", "weekly", "monthly"]).notNull(),
  periodStart: timestamp("periodStart").notNull(),
  periodEnd: timestamp("periodEnd").notNull(),
  notificationSent: boolean("notificationSent").default(false).notNull(),
  agentPaused: boolean("agentPaused").default(false).notNull(),
  acknowledged: boolean("acknowledged").default(false).notNull(),
  acknowledgedAt: timestamp("acknowledgedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BudgetAlertTrigger = typeof budgetAlertTriggers.$inferSelect;
export type InsertBudgetAlertTrigger = typeof budgetAlertTriggers.$inferInsert;

/**
 * Conversation History - Long-term memory for all interactions
 * Uses existing agentSessions table for session management
 */
export const conversationHistory = mysqlTable("conversation_history", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: int("sessionId").notNull(), // FK to agentSessions
  agentId: int("agentId").notNull(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["user", "assistant", "system"]).notNull(),
  content: text("content").notNull(),
  metadata: text("metadata"), // JSON: citations, tool calls, etc
  tokens: int("tokens").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ConversationHistory = typeof conversationHistory.$inferSelect;
export type InsertConversationHistory = typeof conversationHistory.$inferInsert;

/**
 * Agent Memory Store - Persistent long-term memory (facts, preferences, context)
 */
export const agentMemoryStore = mysqlTable("agent_memory_store", {
  id: int("id").autoincrement().primaryKey(),
  agentId: int("agentId").notNull(),
  userId: int("userId"), // null = shared across all users
  memoryType: mysqlEnum("memoryType", ["fact", "preference", "context", "summary"]).notNull(),
  key: varchar("key", { length: 255 }).notNull(), // e.g., "user_name", "favorite_color"
  value: text("value").notNull(),
  confidence: int("confidence").default(100), // 0-100
  source: varchar("source", { length: 255 }), // Where this memory came from
  lastAccessedAt: timestamp("lastAccessedAt").defaultNow().notNull(),
  accessCount: int("accessCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AgentMemoryStore = typeof agentMemoryStore.$inferSelect;
export type InsertAgentMemoryStore = typeof agentMemoryStore.$inferInsert;
