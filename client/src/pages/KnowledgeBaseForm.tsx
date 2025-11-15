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

export default function KnowledgeBaseForm() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    vectorStore: "opensearch",
    embeddingModel: "amazon.titan-embed-text-v1",
    chunkSize: 1000,
    chunkOverlap: 200,
    credentialId: 0,
    roleArn: '',
  });

  // Load credentials
  const { data: credentials, isLoading: loadingCredentials } = trpc.credentials.list.useQuery();

  const createMutation = trpc.knowledge.create.useMutation({
    onSuccess: () => {
      toast.success("Knowledge Base criada com sucesso!");
      setLocation("/knowledge");
    },
    onError: (error) => {
      toast.error(`Erro ao criar: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      name: formData.name,
      description: formData.description,
      vectorStoreType: formData.vectorStore as "opensearch" | "pinecone" | "redis" | "rds",
      embeddingModelArn: formData.embeddingModel,
      credentialId: formData.credentialId,
      roleArn: formData.roleArn || 'arn:aws:iam::123456789012:role/BedrockKnowledgeBaseRole',
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/knowledge">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Criar Knowledge Base</h1>
            <p className="text-muted-foreground mt-2">
              Configure uma nova base de conhecimento para RAG
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Configurações da Knowledge Base</CardTitle>
              <CardDescription>
                Defina as propriedades e configurações de embedding
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Documentação do Produto"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  placeholder="Descreva o conteúdo desta knowledge base..."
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
                    Você precisa <Link href="/credentials" className="text-primary hover:underline">adicionar credenciais AWS</Link> antes de criar uma Knowledge Base.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="roleArn">IAM Role ARN *</Label>
                <Input
                  id="roleArn"
                  placeholder="arn:aws:iam::123456789012:role/BedrockKnowledgeBaseRole"
                  value={formData.roleArn}
                  onChange={(e) => setFormData({ ...formData, roleArn: e.target.value })}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Role IAM com permissões para Bedrock e acesso ao vector store
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="vectorStore">Vector Store</Label>
                  <Select
                    value={formData.vectorStore}
                    onValueChange={(value) => setFormData({ ...formData, vectorStore: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="opensearch">OpenSearch</SelectItem>
                      <SelectItem value="pinecone">Pinecone</SelectItem>
                      <SelectItem value="pgvector">PGVector</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="embeddingModel">Modelo de Embedding</Label>
                  <Select
                    value={formData.embeddingModel}
                    onValueChange={(value) => setFormData({ ...formData, embeddingModel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="amazon.titan-embed-text-v1">Titan Embed Text</SelectItem>
                      <SelectItem value="cohere.embed-english-v3">Cohere Embed English</SelectItem>
                      <SelectItem value="cohere.embed-multilingual-v3">Cohere Embed Multilingual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="chunkSize">Tamanho do Chunk</Label>
                  <Input
                    id="chunkSize"
                    type="number"
                    value={formData.chunkSize}
                    onChange={(e) => setFormData({ ...formData, chunkSize: parseInt(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Número de caracteres por chunk
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="chunkOverlap">Overlap</Label>
                  <Input
                    id="chunkOverlap"
                    type="number"
                    value={formData.chunkOverlap}
                    onChange={(e) => setFormData({ ...formData, chunkOverlap: parseInt(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Sobreposição entre chunks
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 mt-6">
            <Link href="/knowledge">
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </Link>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Criar Knowledge Base
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
