import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Activity, DollarSign, TrendingUp, Zap, AlertCircle, Users, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function Analytics() {
  const [period, setPeriod] = useState<"today" | "week" | "month" | "all">("week");
  const [agentId, setAgentId] = useState<number | undefined>(undefined);
  const [framework, setFramework] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<"success" | "error" | undefined>(undefined);
  
  const { data: agents } = trpc.agents.list.useQuery();
  const { data: dashboard, isLoading } = trpc.analytics.getDashboard.useQuery({ 
    period, 
    agentId,
    framework,
    status 
  });
  const { data: costsByAgent } = trpc.analytics.getCostsByAgent.useQuery({ period });
  const { data: costTrends } = trpc.analytics.getCostTrends.useQuery({ days: 30 });
  const { data: latencyTrends } = trpc.analytics.getLatencyTrends.useQuery({ days: 30 });
  const { data: interactionTrends } = trpc.analytics.getInteractionTrends.useQuery({ days: 30 });

  const exportMutation = trpc.analytics.exportCSV.useQuery(
    { type: "dashboard", period },
    { enabled: false }
  );

  const handleExport = async () => {
    try {
      const result = await exportMutation.refetch();
      if (result.data) {
        const blob = new Blob([result.data.csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = result.data.filename;
        link.click();
        URL.revokeObjectURL(link.href);
        toast.success('Relatório exportado com sucesso!');
      }
    } catch (error) {
      toast.error('Erro ao exportar relatório');
    }
  };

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
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport} disabled={exportMutation.isFetching}>
              <Download className="mr-2 h-4 w-4" />
              {exportMutation.isFetching ? "Exportando..." : "Exportar CSV"}
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex gap-3 flex-wrap">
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

          <Select value={agentId?.toString() || "all"} onValueChange={(v) => setAgentId(v === "all" ? undefined : parseInt(v))}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Todos os Agentes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Agentes</SelectItem>
              {agents?.map((agent) => (
                <SelectItem key={agent.id} value={agent.id.toString()}>
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={framework || "all"} onValueChange={(v) => setFramework(v === "all" ? undefined : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Todos Frameworks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Frameworks</SelectItem>
              <SelectItem value="langgraph">LangGraph</SelectItem>
              <SelectItem value="crewai">CrewAI</SelectItem>
              <SelectItem value="strands">Strands</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>

          <Select value={status || "all"} onValueChange={(v) => setStatus(v === "all" ? undefined : v as any)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Todos Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Status</SelectItem>
              <SelectItem value="success">Sucesso</SelectItem>
              <SelectItem value="error">Erro</SelectItem>
            </SelectContent>
          </Select>

          {(agentId || framework || status) && (
            <Button variant="ghost" size="sm" onClick={() => {
              setAgentId(undefined);
              setFramework(undefined);
              setStatus(undefined);
            }}>
              Limpar Filtros
            </Button>
          )}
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

        {/* Trend Charts */}
        <Card>
          <CardHeader>
            <CardTitle>Tendências ao Longo do Tempo</CardTitle>
            <CardDescription>Visualize a evolução de métricas nos últimos 30 dias</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="costs" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="costs">Custos</TabsTrigger>
                <TabsTrigger value="latency">Latência</TabsTrigger>
                <TabsTrigger value="volume">Volume</TabsTrigger>
              </TabsList>
              
              <TabsContent value="costs" className="space-y-4">
                <div className="h-[300px] mt-4">
                  {costTrends && costTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={costTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => new Date(value).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => `$${value.toFixed(4)}`}
                        />
                        <Tooltip 
                          formatter={(value: any) => [`$${Number(value).toFixed(4)}`, 'Custo']}
                          labelFormatter={(label) => new Date(label).toLocaleDateString('pt-BR')}
                        />
                        <Legend />
                        <Area 
                          type="monotone" 
                          dataKey="totalCostUsd" 
                          stroke="#8884d8" 
                          fill="#8884d8" 
                          fillOpacity={0.6}
                          name="Custo Total (USD)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      Nenhum dado de custo disponível
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="latency" className="space-y-4">
                <div className="h-[300px] mt-4">
                  {latencyTrends && latencyTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={latencyTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => new Date(value).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => `${value}ms`}
                        />
                        <Tooltip 
                          formatter={(value: any) => [`${value}ms`, '']}
                          labelFormatter={(label) => new Date(label).toLocaleDateString('pt-BR')}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="avgLatency" 
                          stroke="#82ca9d" 
                          strokeWidth={2}
                          name="Latência Média"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="maxLatency" 
                          stroke="#ff7c7c" 
                          strokeWidth={1}
                          strokeDasharray="5 5"
                          name="Latência Máxima"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      Nenhum dado de latência disponível
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="volume" className="space-y-4">
                <div className="h-[300px] mt-4">
                  {interactionTrends && interactionTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={interactionTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => new Date(value).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip labelFormatter={(label) => new Date(label).toLocaleDateString('pt-BR')} />
                        <Legend />
                        <Area 
                          type="monotone" 
                          dataKey="successful" 
                          stackId="1"
                          stroke="#82ca9d" 
                          fill="#82ca9d" 
                          name="Bem-sucedidas"
                        />
                        <Area 
                          type="monotone" 
                          dataKey="failed" 
                          stackId="1"
                          stroke="#ff7c7c" 
                          fill="#ff7c7c" 
                          name="Falhas"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      Nenhum dado de interação disponível
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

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
