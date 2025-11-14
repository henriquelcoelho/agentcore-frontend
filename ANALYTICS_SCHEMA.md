# Schema de Analytics e Monitoramento - AgentCore Frontend

## Objetivo

Criar um sistema completo de analytics e monitoramento para rastrear todas as interações com agentes, coletar feedback e NPS, calcular custos operacionais, e fornecer métricas detalhadas de performance e uso.

## Tabelas do Schema

### 1. agent_interactions

Registra todas as interações (invocações) com agentes.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `user_id` (INTEGER) - FK para users
- `session_id` (VARCHAR) - Identificador da sessão
- `input_text` (TEXT) - Texto de entrada do usuário
- `output_text` (TEXT) - Resposta do agente
- `input_tokens` (INTEGER) - Tokens consumidos na entrada
- `output_tokens` (INTEGER) - Tokens gerados na saída
- `total_tokens` (INTEGER) - Total de tokens
- `latency_ms` (INTEGER) - Latência em milissegundos
- `status` (ENUM: 'success', 'error', 'timeout') - Status da interação
- `error_message` (TEXT) - Mensagem de erro se houver
- `model_id` (VARCHAR) - Modelo usado
- `framework` (VARCHAR) - Framework do agente
- `metadata` (JSON) - Metadados adicionais
- `created_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `user_id`, `session_id`, `created_at`, `status`

### 2. agent_feedback

Armazena feedback qualitativo dos usuários sobre interações específicas.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `interaction_id` (INTEGER) - FK para agent_interactions
- `agent_id` (INTEGER) - FK para agents
- `user_id` (INTEGER) - FK para users
- `rating` (INTEGER) - Avaliação de 1 a 5
- `feedback_type` (ENUM: 'helpful', 'not_helpful', 'incorrect', 'offensive', 'other')
- `comment` (TEXT) - Comentário do usuário
- `created_at` (TIMESTAMP)

**Índices:**
- `interaction_id`, `agent_id`, `user_id`, `rating`

### 3. nps_scores

Registra pontuações NPS (Net Promoter Score) dos agentes.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `user_id` (INTEGER) - FK para users
- `score` (INTEGER) - Pontuação de 0 a 10
- `category` (ENUM: 'detractor', 'passive', 'promoter') - Calculado automaticamente
- `comment` (TEXT) - Comentário opcional
- `context` (VARCHAR) - Contexto da avaliação
- `created_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `user_id`, `score`, `category`, `created_at`

### 4. agent_costs

Rastreia custos operacionais por agente e interação.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `interaction_id` (INTEGER) - FK para agent_interactions (nullable)
- `user_id` (INTEGER) - FK para users
- `cost_type` (ENUM: 'inference', 'storage', 'retrieval', 'embedding', 'other')
- `input_tokens` (INTEGER)
- `output_tokens` (INTEGER)
- `total_tokens` (INTEGER)
- `input_cost_usd` (DECIMAL(10, 6)) - Custo de entrada em USD
- `output_cost_usd` (DECIMAL(10, 6)) - Custo de saída em USD
- `total_cost_usd` (DECIMAL(10, 6)) - Custo total em USD
- `model_id` (VARCHAR) - Modelo usado
- `pricing_tier` (VARCHAR) - Tier de preço
- `metadata` (JSON) - Metadados adicionais
- `created_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `user_id`, `cost_type`, `created_at`

### 5. agent_metrics

Armazena métricas agregadas de performance por período.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `period_start` (TIMESTAMP) - Início do período
- `period_end` (TIMESTAMP) - Fim do período
- `period_type` (ENUM: 'hourly', 'daily', 'weekly', 'monthly')
- `total_interactions` (INTEGER)
- `successful_interactions` (INTEGER)
- `failed_interactions` (INTEGER)
- `avg_latency_ms` (DECIMAL(10, 2))
- `p50_latency_ms` (INTEGER)
- `p95_latency_ms` (INTEGER)
- `p99_latency_ms` (INTEGER)
- `total_tokens` (BIGINT)
- `total_cost_usd` (DECIMAL(10, 2))
- `avg_rating` (DECIMAL(3, 2)) - Média de ratings
- `nps_score` (DECIMAL(5, 2)) - NPS do período
- `unique_users` (INTEGER)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `period_start`, `period_type`

### 6. agent_errors

Registra erros detalhados para debugging e análise.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `interaction_id` (INTEGER) - FK para agent_interactions (nullable)
- `user_id` (INTEGER) - FK para users
- `error_type` (VARCHAR) - Tipo do erro
- `error_code` (VARCHAR) - Código do erro
- `error_message` (TEXT) - Mensagem de erro
- `stack_trace` (TEXT) - Stack trace completo
- `request_payload` (JSON) - Payload da requisição
- `response_payload` (JSON) - Payload da resposta
- `severity` (ENUM: 'low', 'medium', 'high', 'critical')
- `resolved` (BOOLEAN) - Se foi resolvido
- `resolution_notes` (TEXT) - Notas de resolução
- `created_at` (TIMESTAMP)
- `resolved_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `error_type`, `severity`, `resolved`, `created_at`

### 7. token_usage

Rastreamento detalhado de uso de tokens por modelo e operação.

**Campos:**
- `id` (SERIAL PRIMARY KEY)
- `agent_id` (INTEGER) - FK para agents
- `interaction_id` (INTEGER) - FK para agent_interactions
- `user_id` (INTEGER) - FK para users
- `model_id` (VARCHAR) - Modelo usado
- `operation_type` (ENUM: 'chat', 'embedding', 'retrieval', 'generation')
- `input_tokens` (INTEGER)
- `output_tokens` (INTEGER)
- `total_tokens` (INTEGER)
- `cached_tokens` (INTEGER) - Tokens em cache (se aplicável)
- `created_at` (TIMESTAMP)

**Índices:**
- `agent_id`, `model_id`, `operation_type`, `created_at`

## Funcionalidades do Sistema

### 1. Tracking Automático

- Interceptar todas as chamadas `trpc.agents.invoke`
- Registrar automaticamente em `agent_interactions`
- Calcular custos em tempo real baseado em pricing tables
- Atualizar métricas agregadas periodicamente

### 2. Dashboard de Analytics

**Métricas Gerais:**
- Total de interações (hoje, semana, mês)
- Custo total acumulado
- NPS médio de todos os agentes
- Taxa de sucesso/erro
- Latência média

**Por Agente:**
- Gráfico de interações ao longo do tempo
- Distribuição de ratings
- Evolução de custos
- Top erros
- Comparação entre agentes

### 3. Feedback e NPS

- Widget de feedback pós-interação
- Formulário de NPS periódico
- Dashboard de análise de sentimento
- Exportação de comentários

### 4. Custos e Billing

- Dashboard de custos por agente
- Breakdown por tipo de operação
- Projeção de custos futuros
- Alertas de budget
- Exportação para billing

### 5. Performance Monitoring

- Gráficos de latência (p50, p95, p99)
- Taxa de erro ao longo do tempo
- Alertas de degradação de performance
- Comparação de modelos

## Pricing Tables (Referência)

### Claude 3.5 Sonnet v2
- Input: $3.00 / 1M tokens
- Output: $15.00 / 1M tokens

### Claude 3 Haiku
- Input: $0.25 / 1M tokens
- Output: $1.25 / 1M tokens

### Titan Embeddings
- Input: $0.10 / 1M tokens

## Queries Úteis

### NPS Calculation
```sql
SELECT 
  agent_id,
  COUNT(*) as total_responses,
  COUNT(CASE WHEN category = 'promoter' THEN 1 END) * 100.0 / COUNT(*) as promoter_pct,
  COUNT(CASE WHEN category = 'detractor' THEN 1 END) * 100.0 / COUNT(*) as detractor_pct,
  (COUNT(CASE WHEN category = 'promoter' THEN 1 END) - COUNT(CASE WHEN category = 'detractor' THEN 1 END)) * 100.0 / COUNT(*) as nps
FROM nps_scores
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY agent_id;
```

### Cost Analysis
```sql
SELECT 
  agent_id,
  DATE(created_at) as date,
  SUM(total_cost_usd) as daily_cost,
  SUM(total_tokens) as daily_tokens,
  COUNT(DISTINCT interaction_id) as interactions
FROM agent_costs
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY agent_id, DATE(created_at)
ORDER BY date DESC;
```

### Performance Metrics
```sql
SELECT 
  agent_id,
  AVG(latency_ms) as avg_latency,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY latency_ms) as p50_latency,
  PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency_ms) as p95_latency,
  PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY latency_ms) as p99_latency,
  COUNT(*) as total_interactions,
  COUNT(CASE WHEN status = 'success' THEN 1 END) * 100.0 / COUNT(*) as success_rate
FROM agent_interactions
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY agent_id;
```
