import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Activity, DollarSign, TrendingUp, Zap, AlertCircle, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export default function Analytics() {
  const [period, setPeriod] = useState<"today" | "week" | "month" | "all">("week");
  
  const { data: dashboard, isLoading } = trpc.analytics.getDashboard.useQuery({ period });
  const { data: costsByAgent } = trpc.analytics.getCostsByAgent.useQuery({ period });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Analytics & Monitoramento</h1>
            <p className="text-muted-foreground mt-2">
              Métricas detalhadas de performance, custos e feedback dos agentes
            </p>
          </div>
          <Select value={period} onValueChange={(v) => setPeriod(v as any)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Última Semana</SelectItem>
              <SelectItem value="month">Último Mês</SelectItem>
              <SelectItem value="all">Todo Período</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Metrics Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Interações</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard?.totalInteractions || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Invocações de agentes no período
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard?.successRate || 0}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                Interações bem-sucedidas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Custo Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${dashboard?.totalCostUsd?.toFixed(4) || "0.0000"}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Custos operacionais acumulados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Latência Média</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard?.avgLatencyMs || 0}ms</div>
              <p className="text-xs text-muted-foreground mt-1">
                Tempo médio de resposta
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">NPS Score</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboard?.npsScore?.toFixed(1) || "N/A"}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Net Promoter Score
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Tokens</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{(dashboard?.totalTokens || 0).toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Tokens consumidos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Costs by Agent */}
        <Card>
          <CardHeader>
            <CardTitle>Custos por Agente</CardTitle>
            <CardDescription>Breakdown de custos operacionais por agente</CardDescription>
          </CardHeader>
          <CardContent>
            {costsByAgent && costsByAgent.length > 0 ? (
              <div className="space-y-4">
                {costsByAgent.map((cost) => (
                  <div key={cost.agentId} className="flex items-center justify-between border-b pb-3">
                    <div>
                      <p className="font-medium">Agente #{cost.agentId}</p>
                      <p className="text-sm text-muted-foreground">
                        {cost.interactions} interações • {cost.totalTokens.toLocaleString()} tokens
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${cost.totalCostUsd.toFixed(4)}</p>
                      <p className="text-xs text-muted-foreground">
                        ${(cost.totalCostUsd / cost.interactions).toFixed(6)}/interação
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum custo registrado no período selecionado
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
