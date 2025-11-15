import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BookOpen, Key, Bot, Database, Zap, Shield } from "lucide-react";

export default function Documentation() {
  return (
    <DashboardLayout>
      <div className="container max-w-5xl py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Documentação</h1>
          <p className="text-muted-foreground text-lg">
            Guia completo para configurar e usar o AgentCore Frontend
          </p>
        </div>

        <Tabs defaultValue="setup" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="setup">Setup Inicial</TabsTrigger>
            <TabsTrigger value="agents">Agentes</TabsTrigger>
            <TabsTrigger value="knowledge">Knowledge Bases</TabsTrigger>
            <TabsTrigger value="advanced">Avançado</TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Key className="h-5 w-5" />
                  <CardTitle>1. Configurar Credenciais AWS</CardTitle>
                </div>
                <CardDescription>
                  Configure suas credenciais AWS para conectar ao Bedrock AgentCore
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Passo 1: Criar usuário IAM</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Acesse o AWS IAM Console</li>
                    <li>Crie um novo usuário com acesso programático</li>
                    <li>Anexe a policy <code className="bg-muted px-1 rounded">AmazonBedrockFullAccess</code></li>
                    <li>Salve o Access Key ID e Secret Access Key</li>
                  </ol>
                </div>

                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Segurança:</strong> Suas credenciais são criptografadas antes de serem salvas no banco de dados.
                  </AlertDescription>
                </Alert>

                <div>
                  <h4 className="font-semibold mb-2">Passo 2: Adicionar credenciais no sistema</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Vá para a página de <a href="/credentials" className="text-primary hover:underline">Credenciais</a></li>
                    <li>Clique em "Adicionar Credencial"</li>
                    <li>Preencha os campos:
                      <ul className="list-disc list-inside ml-6 mt-1">
                        <li><strong>Nome:</strong> Um nome descritivo (ex: "AWS Produção")</li>
                        <li><strong>Access Key ID:</strong> Sua chave de acesso</li>
                        <li><strong>Secret Access Key:</strong> Sua chave secreta</li>
                        <li><strong>Região:</strong> us-east-1 (recomendado para Bedrock)</li>
                      </ul>
                    </li>
                    <li>Clique em "Salvar"</li>
                  </ol>
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">💡 Dica</h4>
                  <p className="text-sm text-muted-foreground">
                    Use o botão "Testar Conexão" para verificar se suas credenciais estão corretas antes de criar agentes.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  <CardTitle>2. Configurar IAM Role para Knowledge Bases</CardTitle>
                </div>
                <CardDescription>
                  Necessário para usar RAG e vector stores
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Criar IAM Role</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>No AWS IAM, crie uma nova Role</li>
                    <li>Tipo de entidade confiável: "AWS Service" → "Bedrock"</li>
                    <li>Anexe as policies:
                      <ul className="list-disc list-inside ml-6 mt-1">
                        <li><code className="bg-muted px-1 rounded">AmazonBedrockFullAccess</code></li>
                        <li><code className="bg-muted px-1 rounded">AmazonS3FullAccess</code></li>
                        <li><code className="bg-muted px-1 rounded">AmazonOpenSearchServiceFullAccess</code></li>
                      </ul>
                    </li>
                    <li>Copie o ARN da Role (ex: <code className="bg-muted px-1 rounded text-xs">arn:aws:iam::123456789012:role/BedrockKBRole</code>)</li>
                  </ol>
                </div>

                <Alert>
                  <AlertDescription>
                    Você precisará deste ARN ao criar Knowledge Bases no sistema.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="agents" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5" />
                  <CardTitle>Criar e Gerenciar Agentes</CardTitle>
                </div>
                <CardDescription>
                  Aprenda a criar agentes inteligentes com AWS Bedrock
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Criar um Agente</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Vá para <a href="/agents" className="text-primary hover:underline">Agentes</a> e clique em "Criar Agente"</li>
                    <li>Preencha os campos:
                      <ul className="list-disc list-inside ml-6 mt-1">
                        <li><strong>Nome:</strong> Nome descritivo do agente</li>
                        <li><strong>Descrição:</strong> Objetivo do agente</li>
                        <li><strong>Instruções:</strong> Como o agente deve se comportar</li>
                        <li><strong>Modelo:</strong> anthropic.claude-3-sonnet-20240229-v1:0 (recomendado)</li>
                        <li><strong>Framework:</strong> LangGraph, CrewAI ou Strands</li>
                        <li><strong>Credencial AWS:</strong> Selecione a credencial configurada</li>
                      </ul>
                    </li>
                    <li>Clique em "Criar" - o agente será preparado automaticamente</li>
                  </ol>
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">📝 Exemplo de Instruções</h4>
                  <pre className="text-xs bg-background p-3 rounded mt-2 overflow-x-auto">
{`Você é um assistente especializado em suporte técnico.
Responda de forma clara e objetiva.
Se não souber a resposta, seja honesto e sugira alternativas.
Sempre forneça exemplos práticos quando possível.`}
                  </pre>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Testar o Agente</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Após criar, vá para a página de teste do agente:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Digite uma mensagem no campo de input</li>
                    <li>Clique em "Enviar" ou pressione Enter</li>
                    <li>O histórico de conversação é salvo automaticamente</li>
                    <li>Avalie a resposta com o widget de feedback</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="knowledge" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  <CardTitle>Knowledge Bases e RAG</CardTitle>
                </div>
                <CardDescription>
                  Configure bases de conhecimento para seus agentes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Criar Knowledge Base</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Vá para <a href="/knowledge" className="text-primary hover:underline">Knowledge Bases</a></li>
                    <li>Clique em "Criar Knowledge Base"</li>
                    <li>Preencha:
                      <ul className="list-disc list-inside ml-6 mt-1">
                        <li><strong>Nome:</strong> Nome da base</li>
                        <li><strong>Descrição:</strong> Tipo de conteúdo</li>
                        <li><strong>Embedding Model:</strong> amazon.titan-embed-text-v1</li>
                        <li><strong>Vector Store:</strong> OpenSearch ou Pinecone</li>
                        <li><strong>Credencial AWS:</strong> Selecione a credencial</li>
                        <li><strong>Role ARN:</strong> Cole o ARN da role criada no setup</li>
                      </ul>
                    </li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Upload de Documentos</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Após criar a KB, clique em "Gerenciar Documentos"</li>
                    <li>Arraste arquivos (PDF, TXT, DOCX) ou clique para selecionar</li>
                    <li>Máximo 10MB por arquivo</li>
                    <li>O sistema fará:
                      <ul className="list-disc list-inside ml-6 mt-1">
                        <li>Upload para S3</li>
                        <li>Criação automática de Data Source</li>
                        <li>Início do Ingestion Job</li>
                        <li>Chunking e indexação no vector store</li>
                      </ul>
                    </li>
                  </ol>
                </div>

                <Alert>
                  <Zap className="h-4 w-4" />
                  <AlertDescription>
                    <strong>RAG Automático:</strong> Após indexação, use retrieve() ou retrieveAndGenerate() para buscar informações nos documentos.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="advanced" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recursos Avançados</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    Analytics e Monitoramento
                  </h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Acompanhe métricas detalhadas de seus agentes:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Custos por interação e totais</li>
                    <li>Latência média e tendências</li>
                    <li>Volume de interações ao longo do tempo</li>
                    <li>NPS e feedback dos usuários</li>
                    <li>Exportação de relatórios em CSV</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Budget Alerts</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Configure alertas para controlar custos:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Defina limites diários, semanais ou mensais</li>
                    <li>Receba notificações em tempo real</li>
                    <li>Pause agentes automaticamente ao exceder budget</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Memória de Conversação</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    O sistema mantém memória automática:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li><strong>Curto prazo:</strong> Sessões ativas (agentSessions)</li>
                    <li><strong>Longo prazo:</strong> Histórico completo (conversationHistory)</li>
                    <li>Continue conversas anteriores usando sessionId</li>
                    <li>Busque e analise conversas passadas</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">MCP Servers e A2A</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Integre servidores externos e agentes de outras plataformas:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Cadastre MCP Servers com endpoint e autenticação</li>
                    <li>Teste conexão antes de usar</li>
                    <li>Importe agentes via A2A (Agent-to-Agent)</li>
                    <li>Configure comunicação entre agentes</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
