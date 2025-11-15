import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, ThumbsUp, ThumbsDown, AlertTriangle, Flag } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface FeedbackWidgetProps {
  interactionId: number;
  agentId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FeedbackWidget({ interactionId, agentId, open, onOpenChange }: FeedbackWidgetProps) {
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [feedbackType, setFeedbackType] = useState<"helpful" | "not_helpful" | "incorrect" | "offensive" | "other" | undefined>();
  const [comment, setComment] = useState("");

  const submitFeedbackMutation = trpc.analytics.submitFeedback.useMutation({
    onSuccess: () => {
      toast.success("Feedback enviado com sucesso!");
      onOpenChange(false);
      // Reset form
      setRating(0);
      setFeedbackType(undefined);
      setComment("");
    },
    onError: (error) => {
      toast.error(`Erro ao enviar feedback: ${error.message}`);
    },
  });

  const handleSubmit = () => {
    if (rating === 0) {
      toast.error("Por favor, selecione uma avaliação");
      return;
    }

    submitFeedbackMutation.mutate({
      interactionId,
      agentId,
      rating,
      feedbackType,
      comment: comment.trim() || undefined,
    });
  };

  const feedbackOptions = [
    { value: "helpful" as const, label: "Útil", icon: ThumbsUp },
    { value: "not_helpful" as const, label: "Não útil", icon: ThumbsDown },
    { value: "incorrect" as const, label: "Incorreto", icon: AlertTriangle },
    { value: "offensive" as const, label: "Ofensivo", icon: Flag },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Avaliar Resposta do Agente</DialogTitle>
          <DialogDescription>
            Sua avaliação nos ajuda a melhorar a qualidade das respostas
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Star Rating */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Avaliação Geral</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="transition-transform hover:scale-110"
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  onClick={() => setRating(star)}
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= (hoveredRating || rating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-xs text-muted-foreground">
                {rating === 1 && "Muito ruim"}
                {rating === 2 && "Ruim"}
                {rating === 3 && "Regular"}
                {rating === 4 && "Bom"}
                {rating === 5 && "Excelente"}
              </p>
            )}
          </div>

          {/* Feedback Type */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo de Feedback (Opcional)</label>
            <div className="grid grid-cols-2 gap-2">
              {feedbackOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFeedbackType(feedbackType === option.value ? undefined : option.value)}
                    className={`flex items-center gap-2 p-3 rounded-lg border transition-colors ${
                      feedbackType === option.value
                        ? "border-primary bg-primary/10"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-sm">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comment */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Comentário (Opcional)</label>
            <Textarea
              placeholder="Compartilhe mais detalhes sobre sua experiência..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={rating === 0 || submitFeedbackMutation.isPending}
          >
            {submitFeedbackMutation.isPending ? "Enviando..." : "Enviar Feedback"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
