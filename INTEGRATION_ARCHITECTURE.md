# Arquitetura de Integração Python/Node.js para AWS AgentCore

## Visão Geral

Este documento descreve a arquitetura de integração entre o frontend Node.js/TypeScript e os serviços Python que se comunicam com o AWS Bedrock AgentCore via Boto3.

## Estrutura de Diretórios

```
server/
├── python/                          # Serviços Python
│   ├── __init__.py
│   ├── requirements.txt             # Dependências Python
│   ├── config.py                    # Configuração AWS
│   ├── bedrock_agent_service.py     # Gerenciamento de agentes
│   ├── bedrock_runtime_service.py   # Invocação e runtime
│   ├── knowledge_base_service.py    # Knowledge bases e RAG
│   ├── data_source_service.py       # Upload e ingestão
│   ├── flow_service.py              # Workflows
│   ├── memory_service.py            # Gerenciamento de memória
│   └── utils.py                     # Utilitários compartilhados
├── services/
│   └── python-bridge.ts             # Bridge Node.js ↔ Python
└── routers/
    ├── agents.ts                    # Router tRPC de agentes
    ├── knowledge.ts                 # Router tRPC de knowledge bases
    ├── mcp.ts                       # Router tRPC de MCP
    └── a2a.ts                       # Router tRPC de A2A
```

## Padrão de Comunicação

### 1. Bridge Node.js ↔ Python

O bridge é responsável por executar scripts Python e gerenciar a comunicação via JSON.

```typescript
// server/services/python-bridge.ts
import { spawn } from 'child_process';
import path from 'path';

interface PythonRequest {
  service: string;
  method: string;
  params: Record<string, any>;
  credentials?: {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
  };
}

interface PythonResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export async function callPythonService(request: PythonRequest): Promise<PythonResponse> {
  return new Promise((resolve, reject) => {
    const pythonPath = path.join(__dirname, '../python');
    const scriptPath = path.join(pythonPath, `${request.service}.py`);
    
    const python = spawn('python3', [scriptPath], {
      cwd: pythonPath,
    });

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Python process exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const response = JSON.parse(stdout);
        resolve(response);
      } catch (error) {
        reject(new Error(`Failed to parse Python response: ${stdout}`));
      }
    });

    // Enviar request via stdin
    python.stdin.write(JSON.stringify(request));
    python.stdin.end();

    // Timeout de 30 segundos
    setTimeout(() => {
      python.kill();
      reject(new Error('Python process timeout'));
    }, 30000);
  });
}
```

### 2. Serviço Python Base

Cada serviço Python segue o mesmo padrão de entrada/saída.

```python
# server/python/bedrock_agent_service.py
import sys
import json
import boto3
from typing import Dict, Any
from config import get_bedrock_client

def create_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Criar novo agente no Bedrock"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.create_agent(
            agentName=params['name'],
            description=params.get('description', ''),
            foundationModel=params['modelId'],
            instruction=params.get('instructions', ''),
            agentResourceRoleArn=params['roleArn'],
        )
        
        return {
            'success': True,
            'data': {
                'agentId': response['agent']['agentId'],
                'agentArn': response['agent']['agentArn'],
                'agentStatus': response['agent']['agentStatus'],
            }
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

def list_agents(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Listar todos os agentes"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.list_agents(maxResults=params.get('limit', 100))
        
        return {
            'success': True,
            'data': {
                'agents': response.get('agentSummaries', []),
                'nextToken': response.get('nextToken')
            }
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

def main():
    """Ponto de entrada do serviço"""
    try:
        # Ler request do stdin
        request = json.loads(sys.stdin.read())
        
        method = request['method']
        params = request.get('params', {})
        credentials = request.get('credentials', {})
        
        # Dispatch para método apropriado
        if method == 'create_agent':
            result = create_agent(params, credentials)
        elif method == 'list_agents':
            result = list_agents(params, credentials)
        else:
            result = {
                'success': False,
                'error': f'Unknown method: {method}'
            }
        
        # Retornar response via stdout
        print(json.dumps(result))
        sys.exit(0)
        
    except Exception as e:
        error_response = {
            'success': False,
            'error': str(e)
        }
        print(json.dumps(error_response))
        sys.exit(1)

if __name__ == '__main__':
    main()
```

### 3. Configuração AWS

```python
# server/python/config.py
import boto3
from typing import Dict, Any

def get_bedrock_client(credentials: Dict[str, Any]):
    """Criar cliente Bedrock Agent com credenciais"""
    return boto3.client(
        'bedrock-agent',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def get_bedrock_runtime_client(credentials: Dict[str, Any]):
    """Criar cliente Bedrock Agent Runtime"""
    return boto3.client(
        'bedrock-agent-runtime',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )
```

## Integração com tRPC Routers

### Exemplo: Router de Agentes

```typescript
// server/routers/agents.ts
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { callPythonService } from "../services/python-bridge";
import { getAwsCredentials } from "../db";

export const agentsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        modelId: z.string(),
        description: z.string().optional(),
        instructions: z.string().optional(),
        credentialId: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Obter credenciais AWS do banco
      const credentials = await getAwsCredentials(input.credentialId, ctx.user.id);
      
      // Chamar serviço Python
      const result = await callPythonService({
        service: 'bedrock_agent_service',
        method: 'create_agent',
        params: {
          name: input.name,
          modelId: input.modelId,
          description: input.description,
          instructions: input.instructions,
          roleArn: credentials.roleArn, // ARN do IAM role
        },
        credentials: {
          accessKeyId: credentials.accessKeyId,
          secretAccessKey: credentials.secretAccessKey,
          region: credentials.region,
        },
      });

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to create agent",
        });
      }

      // Salvar referência no banco de dados local
      const db = await getDb();
      await db.insert(agents).values({
        userId: ctx.user.id,
        credentialId: input.credentialId,
        name: input.name,
        awsAgentId: result.data.agentId,
        awsAgentArn: result.data.agentArn,
        modelId: input.modelId,
        description: input.description,
        instructions: input.instructions,
        status: result.data.agentStatus,
      });

      return result.data;
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    // Retornar agentes do banco local (já sincronizados)
    return getUserAgents(ctx.user.id);
  }),

  sync: protectedProcedure
    .input(z.object({ credentialId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      // Sincronizar agentes da AWS com banco local
      const credentials = await getAwsCredentials(input.credentialId, ctx.user.id);
      
      const result = await callPythonService({
        service: 'bedrock_agent_service',
        method: 'list_agents',
        params: {},
        credentials: {
          accessKeyId: credentials.accessKeyId,
          secretAccessKey: credentials.secretAccessKey,
          region: credentials.region,
        },
      });

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Failed to sync agents",
        });
      }

      // Atualizar banco local com agentes da AWS
      const db = await getDb();
      for (const agent of result.data.agents) {
        await db.insert(agents).values({
          userId: ctx.user.id,
          credentialId: input.credentialId,
          name: agent.agentName,
          awsAgentId: agent.agentId,
          awsAgentArn: agent.agentArn,
          status: agent.agentStatus,
        }).onDuplicateKeyUpdate({
          set: {
            name: agent.agentName,
            status: agent.agentStatus,
          },
        });
      }

      return { success: true, count: result.data.agents.length };
    }),
});
```

## Fluxo de Dados

1. **Frontend** → Chamada tRPC → **Router tRPC**
2. **Router tRPC** → Busca credenciais AWS do banco → **Database**
3. **Router tRPC** → Chama Python Bridge → **python-bridge.ts**
4. **python-bridge.ts** → Spawna processo Python → **bedrock_agent_service.py**
5. **bedrock_agent_service.py** → Chama Boto3 → **AWS Bedrock AgentCore**
6. **AWS** → Retorna resposta → **bedrock_agent_service.py**
7. **bedrock_agent_service.py** → JSON via stdout → **python-bridge.ts**
8. **python-bridge.ts** → Retorna para → **Router tRPC**
9. **Router tRPC** → Salva no banco (se necessário) → **Database**
10. **Router tRPC** → Retorna resposta → **Frontend**

## Otimizações

### 1. Pool de Processos Python
Para melhor performance, manter pool de processos Python prontos:

```typescript
import { Worker } from 'worker_threads';

class PythonProcessPool {
  private workers: Worker[] = [];
  private queue: Array<{ request: any; resolve: any; reject: any }> = [];

  constructor(size: number = 4) {
    for (let i = 0; i < size; i++) {
      this.createWorker();
    }
  }

  private createWorker() {
    // Implementar worker que mantém processo Python vivo
  }

  async execute(request: PythonRequest): Promise<PythonResponse> {
    // Distribuir requests entre workers
  }
}
```

### 2. Cache de Resultados
Cachear listagens e dados que mudam pouco:

```typescript
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300 }); // 5 minutos

export async function getCachedAgents(userId: number, credentialId: number) {
  const cacheKey = `agents:${userId}:${credentialId}`;
  const cached = cache.get(cacheKey);
  
  if (cached) {
    return cached;
  }

  const agents = await fetchAgentsFromAWS(userId, credentialId);
  cache.set(cacheKey, agents);
  
  return agents;
}
```

### 3. Batch Operations
Agrupar múltiplas operações em uma única chamada Python:

```typescript
const results = await callPythonService({
  service: 'bedrock_agent_service',
  method: 'batch_operations',
  params: {
    operations: [
      { method: 'get_agent', params: { agentId: 'agent1' } },
      { method: 'get_agent', params: { agentId: 'agent2' } },
      { method: 'list_action_groups', params: { agentId: 'agent1' } },
    ],
  },
  credentials,
});
```

## Dependências Python

```txt
# server/python/requirements.txt
boto3>=1.40.0
botocore>=1.43.0
```

## Instalação

```bash
cd server/python
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## Segurança

### 1. Credenciais
- Credenciais AWS armazenadas criptografadas no banco
- Descriptografadas apenas no momento do uso
- Nunca expostas ao frontend

### 2. Validação
- Validar ownership de credenciais antes de usar
- Validar ownership de recursos (agentes, KBs) antes de operações
- Rate limiting por usuário

### 3. Timeout
- Timeout de 30s para operações Python
- Timeout de 60s para operações de ingestão
- Retry automático com backoff exponencial

## Monitoramento

### Logs
```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'python-bridge.log' }),
  ],
});

logger.info('Python service called', {
  service: request.service,
  method: request.method,
  userId: ctx.user.id,
  duration: Date.now() - startTime,
});
```

### Métricas
- Tempo de resposta de cada serviço Python
- Taxa de erro por serviço
- Número de chamadas por usuário
- Uso de cache

## Próximos Passos

1. Implementar todos os serviços Python (agents, knowledge bases, runtime, etc.)
2. Criar testes unitários para cada serviço Python
3. Implementar pool de processos para melhor performance
4. Adicionar retry logic e circuit breaker
5. Implementar streaming para respostas longas (invoke_agent)
