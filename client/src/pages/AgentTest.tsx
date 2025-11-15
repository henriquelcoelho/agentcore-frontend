import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { Send, Loader2, ArrowLeft, MessageSquare, BarChart3 } from "lucide-react";
import { Link, useParams } from "wouter";
import { FeedbackWidget } from "@/components/FeedbackWidget";

export default function AgentTest() {
  const params = useParams();
  const [input, setInput] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastInteractionId, setLastInteractionId] = useState<number | null>(null);

  const handleTest = async () => {
    if (!input.trim()) {
      toast.error("Digite uma mensagem para testar");
      return;
    }

    setIsLoading(true);
    try {
      // Simulação de teste - substituir por chamada real à API
      await new Promise(resolve => setTimeout(resolve, 1500));
      setResponse(`Resposta simulada do agente para: "${input}"`);
      // Simular ID de interação
      setLastInteractionId(Math.floor(Math.random() * 1000));
      toast.success("Teste executado com sucesso!");
    } catch (error) {
      toast.error("Erro ao testar agente");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/agents">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Testar Agente</h1>
              <p className="text-muted-foreground mt-2">
                Teste o comportamento do seu agente com diferentes inputs
              </p>
            </div>
          </div>
          <Link href={`/agents/dashboard/${params.id}`}>
            <Button variant="outline">
              <BarChart3 className="mr-2 h-4 w-4" />
              Ver Dashboard
            </Button>
          </Link>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Input</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Digite sua mensagem para o agente..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={4}
              />
              <Button onClick={handleTest} disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Enviar
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {response && (
            <Card>
              <CardHeader>
                <CardTitle>Resposta</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <p className="whitespace-pre-wrap">{response}</p>
                </div>
                <div className="flex justify-end">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setShowFeedback(true)}
                    disabled={!lastInteractionId}
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Avaliar Resposta
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* Feedback Widget */}
      {lastInteractionId && params.id && (
        <FeedbackWidget
          interactionId={lastInteractionId}
          agentId={Number(params.id)}
          open={showFeedback}
          onOpenChange={setShowFeedback}
        />
      )}
    </DashboardLayout>
  );
}
