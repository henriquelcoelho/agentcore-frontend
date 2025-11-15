import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function AgentForm() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    framework: "langgraph" | "crewai" | "strands" | "custom" | "openai" | "autogen";
    modelId: string;
    instructions: string;
    temperature: number;
    credentialId: number;
  }>({
    name: "",
    description: "",
    framework: "langgraph",
    modelId: "anthropic.claude-3-5-sonnet-20241022-v2:0",
    instructions: "",
    temperature: 0.7,
    credentialId: 0,
  });

  // Load credentials
  const { data: credentials, isLoading: loadingCredentials } = trpc.credentials.list.useQuery();

  const createMutation = trpc.agents.create.useMutation({
    onSuccess: () => {
      toast.success("Agente criado com sucesso!");
      setLocation("/agents");
    },
    onError: (error) => {
      toast.error(`Erro ao criar agente: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/agents">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Criar Novo Agente</h1>
            <p className="text-muted-foreground mt-2">
              Configure um novo agente AI para deploy no AgentCore Runtime
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Configurações do Agente</CardTitle>
              <CardDescription>
                Defina as propriedades básicas e comportamento do seu agente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Agente *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Assistente de Vendas"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  placeholder="Descreva o propósito e funcionalidades do agente..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="credential">Credencial AWS *</Label>
                <Select
                  value={formData.credentialId.toString()}
                  onValueChange={(value) => setFormData({ ...formData, credentialId: parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma credencial" />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingCredentials ? (
                      <SelectItem value="0" disabled>Carregando...</SelectItem>
                    ) : credentials && credentials.length > 0 ? (
                      credentials.map((cred) => (
                        <SelectItem key={cred.id} value={cred.id.toString()}>
                          {cred.name} ({cred.region})
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="0" disabled>Nenhuma credencial encontrada</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {(!credentials || credentials.length === 0) && !loadingCredentials && (
                  <p className="text-sm text-muted-foreground">
                    Você precisa <Link href="/credentials" className="text-primary hover:underline">adicionar credenciais AWS</Link> antes de criar um agente.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="framework">Framework</Label>
                  <Select
                    value={formData.framework}
                    onValueChange={(value) => setFormData({ ...formData, framework: value as typeof formData.framework })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="langgraph">LangGraph</SelectItem>
                      <SelectItem value="crewai">CrewAI</SelectItem>
                      <SelectItem value="strands">Strands</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="modelId">Modelo</Label>
                  <Select
                    value={formData.modelId}
                    onValueChange={(value) => setFormData({ ...formData, modelId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="anthropic.claude-3-5-sonnet-20241022-v2:0">Claude 3.5 Sonnet</SelectItem>
                      <SelectItem value="anthropic.claude-3-opus-20240229-v1:0">Claude 3 Opus</SelectItem>
                      <SelectItem value="meta.llama3-70b-instruct-v1:0">Llama 3 70B</SelectItem>
                      <SelectItem value="amazon.titan-text-premier-v1:0">Titan Text Premier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructions">Instruções do Sistema</Label>
                <Textarea
                  id="instructions"
                  placeholder="Você é um assistente útil que..."
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="temperature">Temperatura: {formData.temperature}</Label>
                <input
                  type="range"
                  id="temperature"
                  min="0"
                  max="1"
                  step="0.1"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Controla a aleatoriedade das respostas (0 = determinístico, 1 = criativo)
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 mt-6">
            <Link href="/agents">
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </Link>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Criar Agente
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
