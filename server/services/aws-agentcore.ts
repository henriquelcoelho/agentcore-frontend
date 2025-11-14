/**
 * AWS AgentCore Service Wrapper
 * 
 * This file provides a simplified interface to interact with AWS Bedrock AgentCore APIs.
 * It handles AWS SDK initialization, credential management, and error handling.
 */

import { 
  BedrockAgentClient,
  CreateAgentCommand,
  DeleteAgentCommand,
  GetAgentCommand,
  ListAgentsCommand,
  UpdateAgentCommand,
  CreateKnowledgeBaseCommand,
  DeleteKnowledgeBaseCommand,
  GetKnowledgeBaseCommand,
  ListKnowledgeBasesCommand,
  CreateDataSourceCommand,
  StartIngestionJobCommand,
  type Agent as AWSAgent,
  type KnowledgeBase as AWSKnowledgeBase,
} from "@aws-sdk/client-bedrock-agent";

import {
  BedrockAgentRuntimeClient,
  InvokeAgentCommand,
  RetrieveCommand,
  RetrieveAndGenerateCommand,
} from "@aws-sdk/client-bedrock-agent-runtime";

export interface AwsCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}

/**
 * Initialize Bedrock Agent client with credentials
 */
export function createBedrockAgentClient(credentials: AwsCredentials) {
  return new BedrockAgentClient({
    region: credentials.region,
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
}

/**
 * Initialize Bedrock Agent Runtime client with credentials
 */
export function createBedrockAgentRuntimeClient(credentials: AwsCredentials) {
  return new BedrockAgentRuntimeClient({
    region: credentials.region,
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
}

// ============================================================================
// Agent Management
// ============================================================================

export interface CreateAgentParams {
  agentName: string;
  description?: string;
  foundationModel: string;
  instruction?: string;
  idleSessionTTLInSeconds?: number;
}

export async function createAgent(credentials: AwsCredentials, params: CreateAgentParams) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new CreateAgentCommand({
    agentName: params.agentName,
    description: params.description,
    foundationModel: params.foundationModel,
    instruction: params.instruction,
    idleSessionTTLInSeconds: params.idleSessionTTLInSeconds || 600,
  });

  const response = await client.send(command);
  return response.agent;
}

export async function getAgent(credentials: AwsCredentials, agentId: string) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new GetAgentCommand({
    agentId,
  });

  const response = await client.send(command);
  return response.agent;
}

export async function listAgents(credentials: AwsCredentials) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new ListAgentsCommand({
    maxResults: 100,
  });

  const response = await client.send(command);
  return response.agentSummaries || [];
}

export async function deleteAgent(credentials: AwsCredentials, agentId: string) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new DeleteAgentCommand({
    agentId,
    skipResourceInUseCheck: false,
  });

  const response = await client.send(command);
  return response;
}

// ============================================================================
// Knowledge Base Management
// ============================================================================

export interface CreateKnowledgeBaseParams {
  name: string;
  description?: string;
  roleArn: string;
  storageConfiguration: {
    type: 'OPENSEARCH_SERVERLESS' | 'PINECONE' | 'REDIS_ENTERPRISE_CLOUD' | 'RDS';
    opensearchServerlessConfiguration?: {
      collectionArn: string;
      vectorIndexName: string;
      fieldMapping: {
        vectorField: string;
        textField: string;
        metadataField: string;
      };
    };
  };
}

export async function createKnowledgeBase(credentials: AwsCredentials, params: CreateKnowledgeBaseParams) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new CreateKnowledgeBaseCommand({
    name: params.name,
    description: params.description,
    roleArn: params.roleArn,
    knowledgeBaseConfiguration: {
      type: 'VECTOR',
      vectorKnowledgeBaseConfiguration: {
        embeddingModelArn: `arn:aws:bedrock:${credentials.region}::foundation-model/amazon.titan-embed-text-v1`,
      },
    },
    storageConfiguration: params.storageConfiguration,
  });

  const response = await client.send(command);
  return response.knowledgeBase;
}

export async function getKnowledgeBase(credentials: AwsCredentials, knowledgeBaseId: string) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new GetKnowledgeBaseCommand({
    knowledgeBaseId,
  });

  const response = await client.send(command);
  return response.knowledgeBase;
}

export async function listKnowledgeBases(credentials: AwsCredentials) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new ListKnowledgeBasesCommand({
    maxResults: 100,
  });

  const response = await client.send(command);
  return response.knowledgeBaseSummaries || [];
}

export async function deleteKnowledgeBase(credentials: AwsCredentials, knowledgeBaseId: string) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new DeleteKnowledgeBaseCommand({
    knowledgeBaseId,
  });

  const response = await client.send(command);
  return response;
}

// ============================================================================
// Data Source Management
// ============================================================================

export interface CreateDataSourceParams {
  knowledgeBaseId: string;
  name: string;
  description?: string;
  dataSourceConfiguration: {
    type: 'S3';
    s3Configuration: {
      bucketArn: string;
      inclusionPrefixes?: string[];
    };
  };
}

export async function createDataSource(credentials: AwsCredentials, params: CreateDataSourceParams) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new CreateDataSourceCommand({
    knowledgeBaseId: params.knowledgeBaseId,
    name: params.name,
    description: params.description,
    dataSourceConfiguration: params.dataSourceConfiguration,
  });

  const response = await client.send(command);
  return response.dataSource;
}

export async function startIngestionJob(credentials: AwsCredentials, knowledgeBaseId: string, dataSourceId: string) {
  const client = createBedrockAgentClient(credentials);
  
  const command = new StartIngestionJobCommand({
    knowledgeBaseId,
    dataSourceId,
  });

  const response = await client.send(command);
  return response.ingestionJob;
}

// ============================================================================
// Agent Runtime Operations
// ============================================================================

export interface InvokeAgentParams {
  agentId: string;
  agentAliasId: string;
  sessionId: string;
  inputText: string;
  enableTrace?: boolean;
}

export async function invokeAgent(credentials: AwsCredentials, params: InvokeAgentParams) {
  const client = createBedrockAgentRuntimeClient(credentials);
  
  const command = new InvokeAgentCommand({
    agentId: params.agentId,
    agentAliasId: params.agentAliasId,
    sessionId: params.sessionId,
    inputText: params.inputText,
    enableTrace: params.enableTrace || false,
  });

  const response = await client.send(command);
  return response;
}

export interface RetrieveParams {
  knowledgeBaseId: string;
  retrievalQuery: {
    text: string;
  };
  retrievalConfiguration?: {
    vectorSearchConfiguration: {
      numberOfResults?: number;
    };
  };
}

export async function retrieve(credentials: AwsCredentials, params: RetrieveParams) {
  const client = createBedrockAgentRuntimeClient(credentials);
  
  const command = new RetrieveCommand({
    knowledgeBaseId: params.knowledgeBaseId,
    retrievalQuery: params.retrievalQuery,
    retrievalConfiguration: params.retrievalConfiguration,
  });

  const response = await client.send(command);
  return response.retrievalResults || [];
}

export interface RetrieveAndGenerateParams {
  input: {
    text: string;
  };
  retrieveAndGenerateConfiguration: {
    type: 'KNOWLEDGE_BASE';
    knowledgeBaseConfiguration: {
      knowledgeBaseId: string;
      modelArn: string;
    };
  };
}

export async function retrieveAndGenerate(credentials: AwsCredentials, params: RetrieveAndGenerateParams) {
  const client = createBedrockAgentRuntimeClient(credentials);
  
  const command = new RetrieveAndGenerateCommand(params);

  const response = await client.send(command);
  return response;
}

// ============================================================================
// Error Handling Helper
// ============================================================================

export function handleAwsError(error: any): string {
  if (error.name === 'ResourceNotFoundException') {
    return 'Resource not found';
  }
  if (error.name === 'ValidationException') {
    return `Validation error: ${error.message}`;
  }
  if (error.name === 'AccessDeniedException') {
    return 'Access denied. Check your AWS credentials and permissions.';
  }
  if (error.name === 'ThrottlingException') {
    return 'Request throttled. Please try again later.';
  }
  return error.message || 'An unknown error occurred';
}
