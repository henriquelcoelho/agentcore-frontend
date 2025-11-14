import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { AWS_REGIONS } from "@/const";
import { Plus, Trash2, Key, CheckCircle, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Credentials() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    accessKeyId: "",
    secretAccessKey: "",
    region: "us-east-1",
    isDefault: false,
  });

  const utils = trpc.useUtils();
  const { data: credentials, isLoading } = trpc.credentials.list.useQuery();

  const createMutation = trpc.credentials.create.useMutation({
    onSuccess: () => {
      toast.success("Credencial AWS adicionada com sucesso!");
      setIsDialogOpen(false);
      setFormData({
        name: "",
        accessKeyId: "",
        secretAccessKey: "",
        region: "us-east-1",
        isDefault: false,
      });
      utils.credentials.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao adicionar credencial: ${error.message}`);
    },
  });

  const deleteMutation = trpc.credentials.delete.useMutation({
    onSuccess: () => {
      toast.success("Credencial removida com sucesso!");
      utils.credentials.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao remover credencial: ${error.message}`);
    },
  });

  const testMutation = trpc.credentials.test.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("Credenciais válidas! ✓");
      } else {
        toast.error(`Credenciais inválidas: ${data.message}`);
      }
    },
    onError: (error) => {
      toast.error(`Erro ao testar credenciais: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja remover esta credencial?")) {
      deleteMutation.mutate({ id });
    }
  };

  const handleTest = (id: number) => {
    testMutation.mutate({ id });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Credenciais AWS</h1>
            <p className="text-muted-foreground mt-2">
              Gerencie suas credenciais AWS para conectar ao AgentCore
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Credencial
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Nova Credencial AWS</DialogTitle>
                  <DialogDescription>
                    Adicione suas credenciais AWS para conectar ao Bedrock AgentCore
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome da Credencial</Label>
                    <Input
                      id="name"
                      placeholder="Ex: Produção, Desenvolvimento"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="accessKeyId">Access Key ID</Label>
                    <Input
                      id="accessKeyId"
                      placeholder="AKIAIOSFODNN7EXAMPLE"
                      value={formData.accessKeyId}
                      onChange={(e) => setFormData({ ...formData, accessKeyId: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secretAccessKey">Secret Access Key</Label>
                    <Input
                      id="secretAccessKey"
                      type="password"
                      placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                      value={formData.secretAccessKey}
                      onChange={(e) => setFormData({ ...formData, secretAccessKey: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="region">Região AWS</Label>
                    <Select
                      value={formData.region}
                      onValueChange={(value) => setFormData({ ...formData, region: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AWS_REGIONS.map((region) => (
                          <SelectItem key={region.id} value={region.id}>
                            {region.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isDefault"
                      checked={formData.isDefault}
                      onCheckedChange={(checked) => setFormData({ ...formData, isDefault: checked })}
                    />
                    <Label htmlFor="isDefault" className="cursor-pointer">
                      Definir como padrão
                    </Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Adicionar
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : credentials && credentials.length > 0 ? (
          <div className="grid gap-4">
            {credentials.map((cred) => (
              <Card key={cred.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Key className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {cred.name}
                          {cred.isDefault && (
                            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                              Padrão
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          Access Key: {cred.accessKeyId}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTest(cred.id)}
                        disabled={testMutation.isPending}
                      >
                        {testMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Testar
                          </>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(cred.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Região:</span>
                      <span className="ml-2 font-medium">{cred.region}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Secret Key:</span>
                      <span className="ml-2 font-mono">***hidden***</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Key className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma credencial configurada</h3>
              <p className="text-muted-foreground text-center mb-4 max-w-md">
                Adicione suas credenciais AWS para começar a usar o AgentCore.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Primeira Credencial
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
