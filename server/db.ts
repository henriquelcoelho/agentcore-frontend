import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  agents,
  agentEndpoints,
  knowledgeBases,
  dataSources,
  gateways,
  gatewayTargets,
  mcpServers,
  a2aServers,
  agentMemory,
  credentialProviders,
  workloadIdentities,
  awsCredentials,
  agentSessions,
  executionLogs,
  type Agent,
  type AgentEndpoint,
  type KnowledgeBase,
  type DataSource,
  type Gateway,
  type GatewayTarget,
  type McpServer,
  type A2aServer,
  type AgentMemory,
  type CredentialProvider,
  type WorkloadIdentity,
  type AwsCredential,
  type AgentSession,
  type ExecutionLog,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// AWS Credentials
// ============================================================================

export async function getUserAwsCredentials(userId: number): Promise<AwsCredential[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(awsCredentials).where(eq(awsCredentials.userId, userId)).orderBy(desc(awsCredentials.createdAt));
}

export async function getDefaultAwsCredential(userId: number): Promise<AwsCredential | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(awsCredentials)
    .where(and(eq(awsCredentials.userId, userId), eq(awsCredentials.isDefault, true)))
    .limit(1);
  return result[0];
}

// ============================================================================
// Agents
// ============================================================================

export async function getUserAgents(userId: number): Promise<Agent[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(agents).where(eq(agents.userId, userId)).orderBy(desc(agents.createdAt));
}

export async function getAgentById(agentId: number, userId: number): Promise<Agent | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(agents)
    .where(and(eq(agents.id, agentId), eq(agents.userId, userId)))
    .limit(1);
  return result[0];
}

export async function getAgentEndpoints(agentId: number): Promise<AgentEndpoint[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(agentEndpoints).where(eq(agentEndpoints.agentId, agentId)).orderBy(desc(agentEndpoints.createdAt));
}

// ============================================================================
// Knowledge Bases
// ============================================================================

export async function getUserKnowledgeBases(userId: number): Promise<KnowledgeBase[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(knowledgeBases).where(eq(knowledgeBases.userId, userId)).orderBy(desc(knowledgeBases.createdAt));
}

export async function getKnowledgeBaseById(kbId: number, userId: number): Promise<KnowledgeBase | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(knowledgeBases)
    .where(and(eq(knowledgeBases.id, kbId), eq(knowledgeBases.userId, userId)))
    .limit(1);
  return result[0];
}

export async function getKnowledgeBaseDataSources(kbId: number): Promise<DataSource[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dataSources).where(eq(dataSources.knowledgeBaseId, kbId)).orderBy(desc(dataSources.createdAt));
}

// ============================================================================
// Gateways
// ============================================================================

export async function getUserGateways(userId: number): Promise<Gateway[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(gateways).where(eq(gateways.userId, userId)).orderBy(desc(gateways.createdAt));
}

export async function getGatewayById(gatewayId: number, userId: number): Promise<Gateway | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(gateways)
    .where(and(eq(gateways.id, gatewayId), eq(gateways.userId, userId)))
    .limit(1);
  return result[0];
}

export async function getGatewayTargets(gatewayId: number): Promise<GatewayTarget[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(gatewayTargets).where(eq(gatewayTargets.gatewayId, gatewayId)).orderBy(desc(gatewayTargets.createdAt));
}

// ============================================================================
// MCP Servers
// ============================================================================

export async function getUserMcpServers(userId: number): Promise<McpServer[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(mcpServers).where(eq(mcpServers.userId, userId)).orderBy(desc(mcpServers.createdAt));
}

// ============================================================================
// A2A Servers
// ============================================================================

export async function getUserA2aServers(userId: number): Promise<A2aServer[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(a2aServers).where(eq(a2aServers.userId, userId)).orderBy(desc(a2aServers.createdAt));
}

// ============================================================================
// Agent Memory
// ============================================================================

export async function getAgentMemoryConfigs(agentId: number): Promise<AgentMemory[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(agentMemory).where(eq(agentMemory.agentId, agentId)).orderBy(desc(agentMemory.createdAt));
}

// ============================================================================
// Credential Providers
// ============================================================================

export async function getUserCredentialProviders(userId: number): Promise<CredentialProvider[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(credentialProviders).where(eq(credentialProviders.userId, userId)).orderBy(desc(credentialProviders.createdAt));
}

// ============================================================================
// Workload Identities
// ============================================================================

export async function getUserWorkloadIdentities(userId: number): Promise<WorkloadIdentity[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(workloadIdentities).where(eq(workloadIdentities.userId, userId)).orderBy(desc(workloadIdentities.createdAt));
}

// ============================================================================
// Agent Sessions
// ============================================================================

export async function getAgentSessions(agentId: number): Promise<AgentSession[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(agentSessions).where(eq(agentSessions.agentId, agentId)).orderBy(desc(agentSessions.startedAt));
}

// ============================================================================
// Execution Logs
// ============================================================================

export async function getAgentExecutionLogs(agentId: number, limit = 100): Promise<ExecutionLog[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(executionLogs)
    .where(eq(executionLogs.agentId, agentId))
    .orderBy(desc(executionLogs.timestamp))
    .limit(limit);
}
