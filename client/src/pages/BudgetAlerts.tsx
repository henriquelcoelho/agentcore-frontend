import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { Plus, Bell, BellOff, Trash2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function BudgetAlerts() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [threshold, setThreshold] = useState("");
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [pauseAgent, setPauseAgent] = useState(false);

  const utils = trpc.useUtils();
  const { data: alerts, isLoading } = trpc.budget.list.useQuery();
  const { data: triggers } = trpc.budget.getTriggers.useQuery({ limit: 10 });

  const createMutation = trpc.budget.create.useMutation({
    onSuccess: () => {
      toast.success("Alerta criado com sucesso!");
      utils.budget.list.invalidate();
      setOpen(false);
      // Reset form
      setName("");
      setThreshold("");
      setPeriod("monthly");
      setNotifyEmail(true);
      setNotifyInApp(true);
      setPauseAgent(false);
    },
    onError: (error) => {
      toast.error(`Erro ao criar alerta: ${error.message}`);
    },
  });

  const deleteMutation = trpc.budget.delete.useMutation({
    onSuccess: () => {
      toast.success("Alerta removido!");
      utils.budget.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao remover alerta: ${error.message}`);
    },
  });

  const toggleMutation = trpc.budget.update.useMutation({
    onSuccess: () => {
      utils.budget.list.invalidate();
    },
  });

  const checkAlertsMutation = trpc.budget.checkAlerts.useMutation({
    onSuccess: (data) => {
      if (data.triggered > 0) {
        toast.warning(`${data.triggered} alerta(s) disparado(s)!`);
      } else {
        toast.success("Nenhum alerta disparado");
      }
      utils.budget.getTriggers.invalidate();
    },
  });

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error("Digite um nome para o alerta");
      return;
    }
    if (!threshold || Number(threshold) <= 0) {
      toast.error("Digite um valor válido para o threshold");
      return;
    }

    createMutation.mutate({
      name,
      threshold: Number(threshold),
      period,
      notifyEmail,
      notifyInApp,
      pauseAgent,
    });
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
            <h1 className="text-3xl font-bold">Alertas de Budget</h1>
            <p className="text-muted-foreground mt-2">
              Configure alertas para monitorar custos e evitar surpresas
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => checkAlertsMutation.mutate()}
              disabled={checkAlertsMutation.isPending}
            >
              {checkAlertsMutation.isPending ? "Verificando..." : "Verificar Agora"}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Alerta
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Criar Alerta de Budget</DialogTitle>
                  <DialogDescription>
                    Configure um alerta para ser notificado quando os custos ultrapassarem o limite
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome do Alerta</Label>
                    <Input
                      id="name"
                      placeholder="Ex: Alerta Mensal Geral"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="threshold">Limite de Custo (USD)</Label>
                    <Input
                      id="threshold"
                      type="number"
                      step="0.01"
                      placeholder="10.00"
                      value={threshold}
                      onChange={(e) => setThreshold(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="period">Período</Label>
                    <Select value={period} onValueChange={(v: any) => setPeriod(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Diário</SelectItem>
                        <SelectItem value="weekly">Semanal</SelectItem>
                        <SelectItem value="monthly">Mensal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="notifyEmail">Notificar por Email</Label>
                      <Switch
                        id="notifyEmail"
                        checked={notifyEmail}
                        onCheckedChange={setNotifyEmail}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="notifyInApp">Notificar no App</Label>
                      <Switch
                        id="notifyInApp"
                        checked={notifyInApp}
                        onCheckedChange={setNotifyInApp}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="pauseAgent">Pausar Agente Automaticamente</Label>
                      <Switch
                        id="pauseAgent"
                        checked={pauseAgent}
                        onCheckedChange={setPauseAgent}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleCreate} disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Criando..." : "Criar Alerta"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Active Alerts */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas Ativos</CardTitle>
            <CardDescription>Gerencie seus alertas de budget configurados</CardDescription>
          </CardHeader>
          <CardContent>
            {alerts && alerts.length > 0 ? (
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      {alert.enabled ? (
                        <Bell className="h-5 w-5 text-primary" />
                      ) : (
                        <BellOff className="h-5 w-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium">{alert.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Limite: ${alert.threshold.toFixed(2)} • Período:{" "}
                          {alert.period === "daily" && "Diário"}
                          {alert.period === "weekly" && "Semanal"}
                          {alert.period === "monthly" && "Mensal"}
                        </p>
                        {alert.pauseAgent && (
                          <p className="text-xs text-orange-600 flex items-center gap-1 mt-1">
                            <AlertTriangle className="h-3 w-3" />
                            Pausará agente automaticamente
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={alert.enabled}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ id: alert.id, enabled: checked })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate({ id: alert.id })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Nenhum alerta configurado. Crie seu primeiro alerta para começar a monitorar custos.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Recent Triggers */}
        {triggers && triggers.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Alertas Disparados Recentemente</CardTitle>
              <CardDescription>Histórico de alertas que foram acionados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {triggers.map((trigger) => (
                  <div
                    key={trigger.id}
                    className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-sm">
                        Alerta #{trigger.alertId}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Limite: ${trigger.threshold.toFixed(2)} • Custo Real: ${trigger.actualCost.toFixed(4)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(trigger.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    {trigger.acknowledged ? (
                      <span className="text-xs text-green-600">Reconhecido</span>
                    ) : (
                      <span className="text-xs text-orange-600">Pendente</span>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
