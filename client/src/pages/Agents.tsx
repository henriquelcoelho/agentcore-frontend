import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Plus, Bot, Play, Trash2, Edit, Loader2, Clock, CheckCircle2, XCircle, BarChart3 } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function Agents() {
  const utils = trpc.useUtils();
  const { data: agents, isLoading } = trpc.agents.list.useQuery();

  const deleteMutation = trpc.agents.delete.useMutation({
    onSuccess: () => {
      toast.success("Agente removido com sucesso!");
      utils.agents.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao remover agente: ${error.message}`);
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja remover este agente?")) {
      deleteMutation.mutate({ id });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "deploying":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      active: "default",
      deploying: "secondary",
      failed: "destructive",
      inactive: "outline",
    };
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Agentes</h1>
            <p className="text-muted-foreground mt-2">
              Gerencie seus agentes AI deployados no AgentCore Runtime
            </p>
          </div>
          <Link href="/agents/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Criar Agente
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : agents && agents.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <Card key={agent.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Bot className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="truncate">{agent.name}</CardTitle>
                        <CardDescription className="mt-1 line-clamp-2">
                          {agent.description || "Sem descrição"}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Status:</span>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(agent.status)}
                        {getStatusBadge(agent.status)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Framework:</span>
                      <Badge variant="outline">{agent.framework || "Custom"}</Badge>
                    </div>
                    {agent.modelId && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Modelo:</span>
                        <span className="font-mono text-xs truncate">{agent.modelId}</span>
                      </div>
                    )}
                    <div className="flex gap-2 pt-2">
                      <Link href={`/agents/dashboard/${agent.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <BarChart3 className="mr-2 h-3 w-3" />
                          Dashboard
                        </Button>
                      </Link>
                      <Link href={`/agents/test/${agent.id}`} className="flex-1">
                        <Button variant="default" size="sm" className="w-full">
                          <Play className="mr-2 h-3 w-3" />
                          Testar
                        </Button>
                      </Link>
                      <Link href={`/agents/${agent.id}`}>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-3 w-3" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(agent.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Bot className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum agente criado</h3>
              <p className="text-muted-foreground text-center mb-4 max-w-md">
                Crie seu primeiro agente AI para começar a usar o AgentCore Runtime.
              </p>
              <Link href="/agents/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeiro Agente
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
