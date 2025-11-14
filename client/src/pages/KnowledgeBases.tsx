import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Plus, Database, Trash2, Edit, Loader2, FileText } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function KnowledgeBases() {
  const utils = trpc.useUtils();
  const { data: knowledgeBases, isLoading } = trpc.knowledge.list.useQuery();

  const deleteMutation = trpc.knowledge.delete.useMutation({
    onSuccess: () => {
      toast.success("Knowledge Base removida com sucesso!");
      utils.knowledge.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao remover: ${error.message}`);
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja remover esta Knowledge Base?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Knowledge Bases</h1>
            <p className="text-muted-foreground mt-2">
              Gerencie bases de conhecimento para RAG (Retrieval Augmented Generation)
            </p>
          </div>
          <Link href="/knowledge/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Criar Knowledge Base
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : knowledgeBases && knowledgeBases.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {knowledgeBases.map((kb) => (
              <Card key={kb.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Database className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="truncate">{kb.name}</CardTitle>
                        <CardDescription className="mt-1 line-clamp-2">
                          {kb.description || "Sem descrição"}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Vector Store:</span>
                      <Badge variant="outline">OpenSearch</Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Documentos:</span>
                      <div className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        <span>0</span>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Link href={`/knowledge/${kb.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Edit className="mr-2 h-3 w-3" />
                          Gerenciar
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(kb.id)}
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
              <Database className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma Knowledge Base criada</h3>
              <p className="text-muted-foreground text-center mb-4 max-w-md">
                Crie sua primeira Knowledge Base para habilitar RAG nos seus agentes.
              </p>
              <Link href="/knowledge/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Primeira Knowledge Base
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
