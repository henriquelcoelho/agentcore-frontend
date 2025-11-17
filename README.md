# AgentCore Frontend

> Sistema completo de gerenciamento para AWS Bedrock AgentCore - Crie, gerencie e monitore agentes de IA, Knowledge Bases (RAG), MCP Servers e integrações A2A sem precisar acessar o console da AWS.

![AgentCore Frontend](https://img.shields.io/badge/AWS-Bedrock_AgentCore-FF9900?logo=amazon-aws)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![tRPC](https://img.shields.io/badge/tRPC-11-2596BE?logo=trpc)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python)
![Boto3](https://img.shields.io/badge/Boto3-1.40-FF9900)

## 📋 Índice

- [Visão Geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Uso](#uso)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [APIs e Integrações](#apis-e-integrações)
- [Analytics e Monitoramento](#analytics-e-monitoramento)
- [Desenvolvimento](#desenvolvimento)
- [Documentação Adicional](#documentação-adicional)
- [Licença](#licença)

## 🎯 Visão Geral

O **AgentCore Frontend** é uma plataforma web completa que permite desenvolvedores criarem, gerenciarem e monitorarem agentes de IA usando o AWS Bedrock AgentCore sem precisar interagir diretamente com o console da AWS. O sistema oferece uma interface intuitiva e moderna para todas as operações do AgentCore, incluindo:

- **Gerenciamento de Agentes**: Criação, configuração e invocação de agentes multi-framework (LangGraph, CrewAI, Strands)
- **Knowledge Bases (RAG)**: Upload de documentos, indexação automática e retrieval augmented generation
- **MCP Servers**: Cadastro e integração de Model Context Protocol servers
- **A2A (Agent-to-Agent)**: Importação e comunicação entre agentes externos
- **Analytics Completo**: Tracking de interações, custos, NPS, feedback e métricas de performance
- **Sistema de Memória**: Armazenamento de histórico de conversações (curto e longo prazo)

## ✨ Funcionalidades

### 🤖 Gerenciamento de Agentes

- ✅ Criação de agentes via AWS Bedrock Agent API
- ✅ Suporte a múltiplos frameworks (LangGraph, CrewAI, Strands, Custom)
- ✅ Preparação automática de agentes (PrepareAgent)
- ✅ Criação automática de aliases
- ✅ Invocação de agentes com streaming de respostas
- ✅ Sincronização com agentes existentes na AWS
- ✅ Dashboard individual por agente com métricas detalhadas

### 📚 Knowledge Bases e RAG

- ✅ Criação de Knowledge Bases com vector stores (OpenSearch, Pinecone, etc)
- ✅ Upload de documentos (PDF, TXT, DOCX) para S3
- ✅ Criação automática de Data Sources
- ✅ Ingestion jobs com monitoramento de progresso
- ✅ Retrieve: busca semântica em documentos
- ✅ RetrieveAndGenerate: RAG completo com citations
- ✅ Gerenciamento de documentos indexados

### 🔐 Credenciais AWS

- ✅ Cadastro seguro de credenciais AWS
- ✅ Criptografia AES-256 de Secret Access Keys
- ✅ Validação de credenciais via STS GetCallerIdentity
- ✅ Suporte a múltiplas credenciais por usuário
- ✅ Seletor de credenciais nos formulários
- ✅ Botão "Testar Conexão" para validação

### 📊 Analytics e Monitoramento

- ✅ Tracking automático de todas as interações
- ✅ Cálculo de custos em tempo real por token
- ✅ Gráficos de tendências (custos, latência, volume)
- ✅ Dashboard de métricas consolidadas
- ✅ Exportação de relatórios em CSV
- ✅ Filtros avançados (por agente, framework, status)
- ✅ Widget de feedback pós-interação
- ✅ Sistema de NPS

### 💰 Budget e Alertas

- ✅ Configuração de alertas de budget por agente
- ✅ Notificações em tempo real (polling 30s)
- ✅ Pausa automática de agentes ao exceder budget
- ✅ Múltiplos períodos (diário, semanal, mensal)
- ✅ Histórico de alertas disparados

### 🧠 Sistema de Memória

- ✅ Armazenamento de histórico de conversações
- ✅ Memória de curto prazo (sessões)
- ✅ Memória de longo prazo (banco de dados)
- ✅ Salvamento automático em cada interação
- ✅ Suporte a sessionId para continuar conversas

### 🔌 Integrações

- ✅ MCP Servers: cadastro e teste de conexão
- ✅ A2A Servers: importação de agentes externos
- ✅ Comunicação Agent-to-Agent
- ✅ Upload de arquivos para S3 via storagePut

## 🏗️ Arquitetura

O sistema utiliza uma arquitetura moderna de 3 camadas:

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React 19)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Dashboard   │  │    Agents    │  │  Knowledge   │     │
│  │   Analytics  │  │  Credentials │  │     Bases    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                         ↓ tRPC                              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              BACKEND (Node.js + Express)                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              tRPC Routers (Type-Safe)                │  │
│  │  agents | credentials | knowledge | analytics | ...  │  │
│  └──────────────────────────────────────────────────────┘  │
│                         ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           Python Bridge (child_process)              │  │
│  │         Node.js ↔ Python Communication               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│            PYTHON SERVICES (Boto3 + AWS SDK)                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  bedrock_agent_service.py                            │  │
│  │  bedrock_runtime_service.py                          │  │
│  │  knowledge_base_service.py                           │  │
│  │  config.py (AWS clients + test_credentials)          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                  AWS BEDROCK AGENTCORE                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Agents     │  │   Knowledge  │  │   Runtime    │     │
│  │     API      │  │   Bases API  │  │     API      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Fluxo de Dados

1. **Frontend** → Usuário interage com interface React
2. **tRPC** → Chamadas type-safe do frontend para backend
3. **Backend** → Routers Node.js processam requisições
4. **Python Bridge** → Comunicação via JSON com serviços Python
5. **Boto3** → Serviços Python chamam APIs da AWS
6. **AWS AgentCore** → Operações reais no Bedrock AgentCore

## 🛠️ Tecnologias

### Frontend
- **React 19** - Framework UI
- **TypeScript 5** - Type safety
- **Tailwind CSS 4** - Styling
- **shadcn/ui** - Componentes UI
- **tRPC 11** - Type-safe API client
- **Recharts** - Gráficos e visualizações
- **React Dropzone** - Upload de arquivos
- **Wouter** - Roteamento
- **Sonner** - Toast notifications

### Backend
- **Node.js 22** - Runtime
- **Express 4** - Web framework
- **tRPC 11** - Type-safe API server
- **Drizzle ORM** - Database ORM
- **MySQL/TiDB** - Database
- **SuperJSON** - Serialização de dados
- **Crypto** - Criptografia de credenciais

### Python/AWS
- **Python 3.11** - Runtime Python
- **Boto3 1.40** - AWS SDK
- **AWS Bedrock Agent** - Gerenciamento de agentes
- **AWS Bedrock Runtime** - Invocação de agentes
- **AWS S3** - Armazenamento de documentos
- **AWS STS** - Validação de credenciais

### DevOps
- **Vite** - Build tool
- **pnpm** - Package manager
- **tsx** - TypeScript execution
- **esbuild** - Bundler

## 📦 Pré-requisitos

- **Node.js** >= 22.0.0
- **Python** >= 3.11
- **pnpm** >= 9.0.0
- **MySQL** ou **TiDB** (banco de dados)
- **Credenciais AWS** com permissões:
  - `AmazonBedrockFullAccess`
  - `AmazonS3FullAccess`
  - `AmazonOpenSearchServiceFullAccess`

## 🚀 Instalação

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/agentcore_frontend.git
cd agentcore_frontend
```

### 2. Instale as dependências

```bash
# Instalar dependências Node.js
pnpm install

# Instalar dependências Python
python3.11 -m pip install boto3
```

### 3. Configure as variáveis de ambiente

O sistema já vem pré-configurado com variáveis de ambiente injetadas automaticamente. As principais são:

- `DATABASE_URL` - String de conexão MySQL/TiDB
- `JWT_SECRET` - Secret para cookies de sessão
- `VITE_APP_TITLE` - Título da aplicação
- `CREDENTIAL_ENCRYPTION_KEY` - Chave para criptografia de credenciais

### 4. Configure o banco de dados

```bash
# Aplicar schema ao banco de dados
pnpm db:push
```

### 5. Inicie o servidor de desenvolvimento

```bash
pnpm dev
```

O sistema estará disponível em `http://localhost:3000`

## ⚙️ Configuração

### Cadastrar Credenciais AWS

1. Acesse `/credentials`
2. Clique em "Adicionar Credencial"
3. Preencha:
   - Nome da credencial
   - Access Key ID
   - Secret Access Key
   - Região AWS
4. Clique em "Testar" para validar
5. Salve a credencial

### Criar Primeiro Agente

1. Acesse `/agents/new`
2. Selecione a credencial AWS
3. Configure:
   - Nome do agente
   - Descrição
   - Modelo (Claude, etc)
   - Framework (LangGraph, CrewAI, etc)
   - Role ARN
4. Clique em "Criar Agente"

O sistema automaticamente:
- Cria o agente no AWS Bedrock
- Prepara o agente (PrepareAgent)
- Cria um alias padrão
- Salva no banco de dados

### Criar Knowledge Base

1. Acesse `/knowledge/new`
2. Selecione a credencial AWS
3. Configure:
   - Nome da KB
   - Descrição
   - Embedding model
   - Vector store (OpenSearch, etc)
   - Role ARN
4. Clique em "Criar Knowledge Base"

### Upload de Documentos

1. Acesse `/knowledge/:id/documents`
2. Arraste arquivos ou clique para selecionar
3. Formatos suportados: PDF, TXT, DOCX
4. Tamanho máximo: 10MB por arquivo
5. O sistema automaticamente:
   - Faz upload para S3
   - Cria Data Source
   - Inicia Ingestion Job
   - Monitora progresso

## 📖 Uso

### Invocar Agente

```typescript
// Via tRPC no frontend
const invokeMutation = trpc.agents.invoke.useMutation();

invokeMutation.mutate({
  agentId: 1,
  input: "Olá, como você pode me ajudar?",
  sessionId: "session-123", // Opcional: para continuar conversa
});
```

### Retrieve (RAG)

```typescript
// Buscar documentos relevantes
const retrieveMutation = trpc.knowledge.retrieve.useMutation();

retrieveMutation.mutate({
  knowledgeBaseId: 1,
  query: "Como configurar agentes?",
  maxResults: 5,
});
```

### Retrieve and Generate (RAG Completo)

```typescript
// Buscar + Gerar resposta
const ragMutation = trpc.knowledge.retrieveAndGenerate.useMutation();

ragMutation.mutate({
  knowledgeBaseId: 1,
  input: "Explique como funciona o RAG",
});
```

## 📁 Estrutura do Projeto

```
agentcore_frontend/
├── client/                    # Frontend React
│   ├── public/               # Assets estáticos
│   └── src/
│       ├── components/       # Componentes reutilizáveis
│       │   ├── ui/          # shadcn/ui components
│       │   ├── DashboardLayout.tsx
│       │   ├── FeedbackWidget.tsx
│       │   └── Map.tsx
│       ├── pages/           # Páginas da aplicação
│       │   ├── Home.tsx
│       │   ├── Agents.tsx
│       │   ├── AgentForm.tsx
│       │   ├── AgentTest.tsx
│       │   ├── AgentDashboard.tsx
│       │   ├── KnowledgeBases.tsx
│       │   ├── KnowledgeBaseForm.tsx
│       │   ├── KnowledgeDocuments.tsx
│       │   ├── Credentials.tsx
│       │   ├── Analytics.tsx
│       │   ├── BudgetAlerts.tsx
│       │   ├── MCPServers.tsx
│       │   ├── A2AServers.tsx
│       │   └── Documentation.tsx
│       ├── hooks/           # Custom hooks
│       │   └── useBudgetAlerts.ts
│       ├── lib/
│       │   └── trpc.ts      # tRPC client
│       ├── App.tsx          # Rotas principais
│       ├── main.tsx         # Entry point
│       └── index.css        # Estilos globais
├── server/                   # Backend Node.js
│   ├── _core/               # Core framework
│   │   ├── index.ts         # Express server
│   │   ├── trpc.ts          # tRPC setup
│   │   ├── context.ts       # Request context
│   │   ├── cookies.ts       # Session management
│   │   ├── llm.ts           # LLM integration
│   │   └── oauth.ts         # OAuth flow
│   ├── python/              # Python services
│   │   ├── __init__.py
│   │   ├── config.py        # AWS clients + test_credentials
│   │   ├── utils.py
│   │   ├── bedrock_agent_service.py
│   │   ├── bedrock_runtime_service.py
│   │   └── knowledge_base_service.py
│   ├── services/            # Node.js services
│   │   ├── python-bridge.ts # Python communication
│   │   ├── analytics-tracker.ts
│   │   └── report-exporter.ts
│   ├── routers/             # tRPC routers
│   │   ├── agents.ts
│   │   ├── credentials.ts
│   │   ├── knowledge.ts
│   │   ├── mcp.ts
│   │   ├── a2a.ts
│   │   ├── analytics.ts
│   │   └── budget.ts
│   ├── db.ts                # Database helpers
│   └── routers.ts           # Router aggregation
├── drizzle/                 # Database schema
│   └── schema.ts            # 22 tabelas
├── shared/                  # Shared types
│   └── const.ts
├── ARCHITECTURE.md          # Arquitetura detalhada
├── INTEGRATION_ANALYSIS.md  # Análise de integração
├── ANALYTICS_SCHEMA.md      # Schema de analytics
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🔌 APIs e Integrações

### AWS Bedrock Agent APIs

O sistema integra com as seguintes APIs do AWS Bedrock AgentCore:

#### Control Plane (bedrock-agent)

- `CreateAgent` - Criar agente
- `UpdateAgent` - Atualizar agente
- `DeleteAgent` - Deletar agente
- `GetAgent` - Obter detalhes do agente
- `ListAgents` - Listar agentes
- `PrepareAgent` - Preparar agente para uso
- `CreateAgentAlias` - Criar alias
- `ListAgentAliases` - Listar aliases
- `CreateKnowledgeBase` - Criar Knowledge Base
- `DeleteKnowledgeBase` - Deletar Knowledge Base
- `GetKnowledgeBase` - Obter detalhes da KB
- `ListKnowledgeBases` - Listar KBs
- `CreateDataSource` - Criar fonte de dados
- `StartIngestionJob` - Iniciar indexação
- `GetIngestionJob` - Status da indexação

#### Data Plane (bedrock-agent-runtime)

- `InvokeAgent` - Invocar agente
- `Retrieve` - Buscar documentos
- `RetrieveAndGenerate` - RAG completo

#### STS (Security Token Service)

- `GetCallerIdentity` - Validar credenciais

### tRPC Endpoints

Todos os endpoints são type-safe e auto-documentados:

```typescript
// Agentes
trpc.agents.list.useQuery()
trpc.agents.create.useMutation()
trpc.agents.update.useMutation()
trpc.agents.delete.useMutation()
trpc.agents.sync.useMutation()
trpc.agents.invoke.useMutation()

// Credenciais
trpc.credentials.list.useQuery()
trpc.credentials.create.useMutation()
trpc.credentials.test.useMutation()
trpc.credentials.delete.useMutation()

// Knowledge Bases
trpc.knowledge.list.useQuery()
trpc.knowledge.create.useMutation()
trpc.knowledge.delete.useMutation()
trpc.knowledge.retrieve.useMutation()
trpc.knowledge.retrieveAndGenerate.useMutation()
trpc.knowledge.uploadDocument.useMutation()

// Analytics
trpc.analytics.getDashboard.useQuery()
trpc.analytics.getCostTrends.useQuery()
trpc.analytics.getLatencyTrends.useQuery()
trpc.analytics.getInteractionTrends.useQuery()
trpc.analytics.getAgentMetrics.useQuery()
trpc.analytics.exportCSV.useMutation()

// Budget
trpc.budget.list.useQuery()
trpc.budget.create.useMutation()
trpc.budget.update.useMutation()
trpc.budget.delete.useMutation()
trpc.budget.checkAlerts.useMutation()
```

## 📊 Analytics e Monitoramento

### Tabelas de Analytics

O sistema possui 7 tabelas dedicadas a analytics:

1. **agent_interactions** - Todas as interações com agentes
2. **agent_feedback** - Feedback dos usuários
3. **nps_scores** - Scores de NPS
4. **agent_costs** - Custos por agente
5. **token_usage** - Uso de tokens
6. **agent_metrics** - Métricas de performance
7. **agent_errors** - Logs de erros

### Tracking Automático

Cada invocação de agente automaticamente:
- Registra interação em `agent_interactions`
- Calcula custos baseado em tokens
- Atualiza métricas de latência
- Salva histórico de conversação
- Verifica alertas de budget

### Cálculo de Custos

O sistema usa pricing tables dos modelos AWS Bedrock:

```typescript
const BEDROCK_PRICING = {
  'anthropic.claude-3-sonnet': {
    inputTokens: 0.003 / 1000,   // $0.003 per 1K tokens
    outputTokens: 0.015 / 1000,  // $0.015 per 1K tokens
  },
  // ... outros modelos
};
```

Custos são calculados em tempo real:
```
custo = (inputTokens * preçoInput) + (outputTokens * preçoOutput)
```

## 🔧 Desenvolvimento

### Comandos Disponíveis

```bash
# Desenvolvimento
pnpm dev              # Inicia dev server

# Build
pnpm build            # Build para produção
pnpm preview          # Preview do build

# Database
pnpm db:push          # Aplicar schema ao banco
pnpm db:studio        # Abrir Drizzle Studio

# Testes
pnpm test             # Rodar testes (se configurado)

# Linting
pnpm lint             # Lint do código
```

### Adicionar Nova Tabela

1. Edite `drizzle/schema.ts`:
```typescript
export const minhaTabela = mysqlTable("minha_tabela", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
```

2. Aplique ao banco:
```bash
pnpm db:push
```

### Adicionar Novo Router tRPC

1. Crie `server/routers/meuRouter.ts`:
```typescript
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";

export const meuRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    // Lógica aqui
  }),
});
```

2. Registre em `server/routers.ts`:
```typescript
import { meuRouter } from "./routers/meuRouter";

export const appRouter = router({
  // ... outros routers
  meu: meuRouter,
});
```

3. Use no frontend:
```typescript
const { data } = trpc.meu.list.useQuery();
```

### Adicionar Nova Página

1. Crie `client/src/pages/MinhaPage.tsx`:
```typescript
import DashboardLayout from "@/components/DashboardLayout";

export default function MinhaPage() {
  return (
    <DashboardLayout>
      <h1>Minha Página</h1>
    </DashboardLayout>
  );
}
```

2. Adicione rota em `client/src/App.tsx`:
```typescript
import MinhaPage from "./pages/MinhaPage";

<Route path="/minha-pagina" component={MinhaPage} />
```

## 📚 Documentação Adicional

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Arquitetura detalhada do sistema
- **[INTEGRATION_ANALYSIS.md](./INTEGRATION_ANALYSIS.md)** - Análise completa de integração
- **[ANALYTICS_SCHEMA.md](./ANALYTICS_SCHEMA.md)** - Schema de analytics
- **[/docs](http://localhost:3000/docs)** - Documentação interativa no sistema

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](./LICENSE) para mais detalhes.

## 🙏 Agradecimentos

- AWS Bedrock AgentCore Team
- Comunidade tRPC
- shadcn/ui
- Todos os contribuidores

## 📞 Suporte

Para questões e suporte:
- Abra uma [Issue](https://github.com/seu-usuario/agentcore_frontend/issues)
- Entre em contato via [email](mailto:seu-email@exemplo.com)

---

**Desenvolvido com ❤️ para simplificar o desenvolvimento de agentes de IA**
