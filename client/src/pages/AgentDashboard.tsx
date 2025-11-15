import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Activity, DollarSign, Zap, TrendingUp, Star, CheckCircle, XCircle } from "lucide-react";
import { Link, useParams } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function AgentDashboard() {
  const params = useParams();
  const agentId = Number(params.id);

  const { data: metrics, isLoading } = trpc.analytics.getAgentMetrics.useQuery({ agentId, days: 30 });
  const { data: agent } = trpc.agents.list.useQuery();

  const currentAgent = agent?.find(a => a.id === agentId);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!metrics) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Nenhuma métrica disponível para este agente</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/agents">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Dashboard do Agente #{agentId}</h1>
            {currentAgent && (
              <p className="text-muted-foreground mt-1">{currentAgent.name}</p>
            )}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Interações</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalInteractions}</div>
              <div className="flex gap-2 mt-2">
                <Badge variant="outline" className="text-green-600">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {metrics.successfulInteractions} sucesso
                </Badge>
                <Badge variant="outline" className="text-red-600">
                  <XCircle className="h-3 w-3 mr-1" />
                  {metrics.failedInteractions} falhas
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Custo Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${metrics.totalCost.toFixed(4)}</div>
              <p className="text-xs text-muted-foreground mt-2">
                ${metrics.avgCostPerInteraction.toFixed(6)} por interação
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Latência Média</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.avgLatency}ms</div>
              <p className="text-xs text-muted-foreground mt-2">
                Últimos {metrics.period} dias
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.successRate}%</div>
              <p className="text-xs text-muted-foreground mt-2">
                {metrics.successfulInteractions} de {metrics.totalInteractions} interações
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Feedback & NPS */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Avaliação dos Usuários</CardTitle>
              <CardDescription>Feedback recebido nas interações</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="flex items-center">
                  <Star className="h-8 w-8 fill-yellow-400 text-yellow-400" />
                  <span className="text-3xl font-bold ml-2">{metrics.avgRating.toFixed(1)}</span>
                  <span className="text-muted-foreground ml-1">/5</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Baseado em {metrics.totalFeedback} avaliações
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Net Promoter Score (NPS)</CardTitle>
              <CardDescription>Probabilidade de recomendação</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="text-3xl font-bold">{Math.round(metrics.avgNps)}</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.avgNps >= 50 && "Excelente"}
                  {metrics.avgNps >= 0 && metrics.avgNps < 50 && "Bom"}
                  {metrics.avgNps < 0 && "Precisa melhorar"}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Interactions */}
        <Card>
          <CardHeader>
            <CardTitle>Interações Recentes</CardTitle>
            <CardDescription>Últimas 10 interações registradas</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.recentInteractions && metrics.recentInteractions.length > 0 ? (
              <div className="space-y-2">
                {metrics.recentInteractions.map((interaction) => (
                  <div
                    key={interaction.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {interaction.status === "success" ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      <div>
                        <p className="text-sm font-medium">Interação #{interaction.id}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(interaction.createdAt).toLocaleString("pt-BR")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{interaction.latencyMs}ms</p>
                      <p className="text-xs text-muted-foreground">Latência</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma interação recente
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
