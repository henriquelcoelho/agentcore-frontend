# Arquitetura do AgentCore Frontend

## Visão Geral

O AgentCore Frontend é uma aplicação web completa que fornece uma interface intuitiva para gerenciar todos os recursos do AWS Bedrock AgentCore sem necessidade de acessar o console da AWS. A aplicação utiliza uma arquitetura moderna baseada em React, tRPC e Express, com integração direta às APIs da AWS.

## Stack Tecnológica

### Frontend
- **React 19**: Framework principal para UI
- **Tailwind CSS 4**: Estilização e design system
- **shadcn/ui**: Componentes de UI modernos e acessíveis
- **tRPC**: Type-safe API client
- **Wouter**: Roteamento leve
- **TanStack Query**: Gerenciamento de estado e cache

### Backend
- **Express 4**: Servidor HTTP
- **tRPC 11**: API type-safe end-to-end
- **Drizzle ORM**: ORM para MySQL/TiDB
- **AWS SDK v3**: Integração com serviços AWS
- **Superjson**: Serialização de tipos complexos

### Banco de Dados
- **MySQL/TiDB**: Armazenamento de metadados e configurações

## Arquitetura de Componentes

### 1. Camada de Apresentação (Frontend)

```
client/
├── src/
│   ├── pages/
│   │   ├── agents/          # Gerenciamento de agentes
│   │   ├── knowledge-bases/ # RAG e knowledge bases
│   │   ├── gateways/        # Gateway e ferramentas
│   │   ├── memory/          # Memory management
│   │   ├── mcp/             # MCP servers
│   │   ├── a2a/             # Agent-to-Agent
│   │   ├── identity/        # Identity management
│   │   └── observability/   # Monitoramento
│   ├── components/
│   │   ├── ui/              # Componentes shadcn/ui
│   │   ├── agents/          # Componentes específicos de agentes
│   │   ├── knowledge/       # Componentes de knowledge base
│   │   └── shared/          # Componentes compartilhados
│   └── lib/
│       ├── trpc.ts          # Cliente tRPC
│       ├── aws-client.ts    # Wrapper AWS SDK
│       └── utils.ts         # Utilitários
```

### 2. Camada de Aplicação (Backend)

```
server/
├── routers/
│   ├── agents.ts            # Operações de agentes
│   ├── knowledgeBases.ts    # Operações de KB
│   ├── gateways.ts          # Operações de gateway
│   ├── memory.ts            # Operações de memória
│   ├── mcp.ts               # Operações MCP
│   ├── a2a.ts               # Operações A2A
│   └── identity.ts          # Operações de identidade
├── services/
│   ├── aws/
│   │   ├── agentcore.ts     # Cliente AgentCore
│   │   ├── bedrock.ts       # Cliente Bedrock
│   │   └── cloudwatch.ts    # Cliente CloudWatch
│   └── db/
│       ├── agents.ts        # Queries de agentes
│       ├── knowledgeBases.ts # Queries de KB
│       └── ...
└── db.ts                    # Database helpers
```

### 3. Camada de Dados

```
drizzle/
├── schema.ts                # Schema do banco
│   ├── users                # Usuários
│   ├── agents               # Metadados de agentes
│   ├── knowledgeBases       # Metadados de KB
│   ├── gateways             # Configurações de gateway
│   ├── mcpServers           # Servidores MCP
│   ├── awsCredentials       # Credenciais AWS
│   └── ...
└── migrations/              # Migrações
```

## Fluxo de Dados

### 1. Gerenciamento de Agentes

```
User → UI Component → tRPC Client → tRPC Router → AWS SDK → AgentCore API
                                                      ↓
                                                   Database (metadata)
```

### 2. Knowledge Base e RAG

```
User → Upload UI → tRPC → S3 (files) → AWS Bedrock KB API → Vector Store
                     ↓
                  Database (metadata)
```

### 3. Invocação de Agente

```
User → Agent UI → tRPC → AgentCore Runtime API → Streaming Response
                                                      ↓
                                                  CloudWatch Logs
```

## Integrações AWS

### APIs Utilizadas

1. **bedrock-agentcore-control** (Control Plane)
   - CreateAgentRuntime, UpdateAgentRuntime, DeleteAgentRuntime
   - CreateAgentRuntimeEndpoint, ListAgentRuntimeEndpoints
   - CreateMemory, UpdateMemory, DeleteMemory
   - CreateGateway, CreateGatewayTarget
   - CreateOauth2CredentialProvider, CreateApiKeyCredentialProvider

2. **bedrock-agentcore** (Data Plane)
   - InvokeAgentRuntime
   - CreateSession, GetSession
   - CreateEvent, RetrieveMemoryRecords
   - CallGatewayTool, ListGatewayTools

3. **bedrock-agent** (Knowledge Bases)
   - CreateKnowledgeBase, UpdateKnowledgeBase
   - CreateDataSource, StartIngestionJob
   - Retrieve, RetrieveAndGenerate

4. **cloudwatch-logs**
   - GetLogEvents, FilterLogEvents
   - Para visualização de logs e traces

## Schema do Banco de Dados

### Tabelas Principais

#### users
- id, openId, name, email, role, createdAt, updatedAt

#### aws_credentials
- id, userId, accessKeyId, secretAccessKey (encrypted), region, isDefault

#### agents
- id, userId, agentRuntimeArn, name, description, modelId, instructions, status, version, createdAt, updatedAt

#### agent_endpoints
- id, agentId, endpointArn, endpointUrl, status, createdAt

#### knowledge_bases
- id, userId, knowledgeBaseId, knowledgeBaseArn, name, description, embeddingModelArn, vectorStoreType, status, createdAt

#### data_sources
- id, knowledgeBaseId, dataSourceId, name, s3BucketName, s3Prefix, status, createdAt

#### gateways
- id, userId, gatewayId, gatewayArn, name, description, createdAt

#### gateway_targets
- id, gatewayId, targetId, targetType (lambda|openapi|mcp), configuration, createdAt

#### mcp_servers
- id, userId, name, endpoint, protocol, authentication, status, createdAt

#### agent_memory
- id, agentId, memoryId, memoryType (short|long), configuration, createdAt

## Segurança

### Autenticação
- Manus OAuth para autenticação de usuários
- JWT tokens para sessões
- Role-based access control (admin/user)

### Credenciais AWS
- Armazenamento criptografado de credenciais AWS
- Suporte a IAM roles e temporary credentials
- Isolamento por usuário

### Autorização
- Cada usuário só acessa seus próprios recursos
- Validação de ownership em todas as operações
- Protected procedures no tRPC

## Performance

### Caching
- TanStack Query para cache de dados no frontend
- Cache de metadados no banco de dados
- Invalidação inteligente de cache

### Otimizações
- Lazy loading de componentes
- Paginação de listas
- Streaming de respostas de agentes
- Debouncing de buscas e filtros

## Monitoramento

### Observability
- Logs estruturados no servidor
- Integração com CloudWatch
- Traces de execução de agentes
- Métricas de performance

### Error Handling
- Error boundaries no React
- Tratamento de erros no tRPC
- Retry automático para falhas temporárias
- Feedback visual de erros para usuários

## Deployment

### Desenvolvimento
- Dev server com hot reload
- Proxy para APIs AWS
- Mock de serviços quando necessário

### Produção
- Build otimizado com Vite
- Servidor Express em produção
- Conexão direta com AWS
- CDN para assets estáticos

## Extensibilidade

### Novos Recursos AWS
- Adicionar novo router em `server/routers/`
- Criar service wrapper em `server/services/aws/`
- Adicionar schema no banco se necessário
- Criar UI components e pages

### Integrações Externas
- Gateway suporta qualquer API via OpenAPI
- MCP servers podem ser adicionados dinamicamente
- A2A permite integração com agentes externos
