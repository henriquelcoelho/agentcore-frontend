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
