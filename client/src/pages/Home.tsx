import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Bot, Database, Network, Server, ArrowRight, Plus } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  // Fetch stats
  const { data: agents } = trpc.agents.list.useQuery(undefined, { enabled: isAuthenticated });
  const { data: knowledgeBases } = trpc.knowledge.list.useQuery(undefined, { enabled: isAuthenticated });
  const { data: mcpServers } = trpc.mcp.list.useQuery(undefined, { enabled: isAuthenticated });
  const { data: a2aServers } = trpc.a2a.list.useQuery(undefined, { enabled: isAuthenticated });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md w-full space-y-8 p-8">
          <div className="text-center">
            <img src={APP_LOGO} alt={APP_TITLE} className="mx-auto h-24 w-24 rounded-lg mb-6" />
            <h1 className="text-4xl font-bold mb-2">{APP_TITLE}</h1>
            <p className="text-lg text-muted-foreground mb-8">
              Gerencie seus agentes, RAGs e sistemas multi-agente do AWS AgentCore sem acessar o console da AWS.
            </p>
            <Button asChild size="lg" className="w-full">
              <a href={getLoginUrl()}>Entrar para começar</a>
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-card rounded-lg border">
              <Bot className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="text-sm font-medium">Agentes</p>
            </div>
            <div className="text-center p-4 bg-card rounded-lg border">
              <Database className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="text-sm font-medium">RAG</p>
            </div>
            <div className="text-center p-4 bg-card rounded-lg border">
              <Server className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="text-sm font-medium">MCP</p>
            </div>
            <div className="text-center p-4 bg-card rounded-lg border">
              <Network className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="text-sm font-medium">A2A</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Bem-vindo ao AgentCore Frontend. Gerencie todos os seus recursos AWS AgentCore em um só lugar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Agentes</CardTitle>
              <Bot className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{agents?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Agentes ativos
              </p>
              <Link href="/agents">
                <Button variant="link" className="p-0 h-auto mt-2">
                  Ver todos <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Knowledge Bases</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{knowledgeBases?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Bases de conhecimento
              </p>
              <Link href="/knowledge">
                <Button variant="link" className="p-0 h-auto mt-2">
                  Ver todas <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">MCP Servers</CardTitle>
              <Server className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{mcpServers?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Servidores MCP
              </p>
              <Link href="/mcp">
                <Button variant="link" className="p-0 h-auto mt-2">
                  Ver todos <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">A2A Servers</CardTitle>
              <Network className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{a2aServers?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Agentes externos
              </p>
              <Link href="/a2a">
                <Button variant="link" className="p-0 h-auto mt-2">
                  Ver todos <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Início Rápido</CardTitle>
              <CardDescription>
                Comece a usar o AgentCore em poucos passos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                  1
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">Configure suas credenciais AWS</h4>
                  <p className="text-sm text-muted-foreground">
                    Adicione suas credenciais AWS para conectar ao AgentCore
                  </p>
                  <Link href="/credentials">
                    <Button variant="link" className="p-0 h-auto mt-1">
                      Configurar agora
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                  2
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">Crie seu primeiro agente</h4>
                  <p className="text-sm text-muted-foreground">
                    Configure um agente com modelo de linguagem e instruções
                  </p>
                  <Link href="/agents">
                    <Button variant="link" className="p-0 h-auto mt-1">
                      Criar agente
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                  3
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">Configure uma Knowledge Base</h4>
                  <p className="text-sm text-muted-foreground">
                    Adicione dados privados para RAG (Retrieval Augmented Generation)
                  </p>
                  <Link href="/knowledge">
                    <Button variant="link" className="p-0 h-auto mt-1">
                      Criar knowledge base
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recursos</CardTitle>
              <CardDescription>
                Explore todas as capacidades do AgentCore
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Bot className="h-5 w-5 text-primary" />
                  <span className="font-medium">Agentes Multi-Framework</span>
                </div>
                <Link href="/agents">
                  <Button variant="ghost" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Database className="h-5 w-5 text-primary" />
                  <span className="font-medium">RAG & Vector Stores</span>
                </div>
                <Link href="/knowledge">
                  <Button variant="ghost" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Server className="h-5 w-5 text-primary" />
                  <span className="font-medium">MCP Integration</span>
                </div>
                <Link href="/mcp">
                  <Button variant="ghost" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Network className="h-5 w-5 text-primary" />
                  <span className="font-medium">Agent-to-Agent (A2A)</span>
                </div>
                <Link href="/a2a">
                  <Button variant="ghost" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
