import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useParams, Link } from "wouter";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Upload, File, Trash2, ArrowLeft, Loader2, FileText, CheckCircle2, AlertCircle } from "lucide-react";

export default function KnowledgeDocuments() {
  const params = useParams();
  const kbId = parseInt(params.id || "0");
  const [uploading, setUploading] = useState(false);

  const utils = trpc.useUtils();
  
  // Placeholder - substituir por query real
  const documents = [
    { id: 1, name: "manual-produto.pdf", size: 2048000, chunks: 45, status: "indexed", uploadedAt: new Date() },
    { id: 2, name: "faq.txt", size: 512000, chunks: 12, status: "processing", uploadedAt: new Date() },
  ];

  const uploadMutation = trpc.knowledge.uploadDocument.useMutation({
    onSuccess: (data) => {
      toast.success(`Upload concluído! Injeção iniciada.`);
      if (data.ingestionStatus === 'IN_PROGRESS') {
        toast.info('Documentos sendo indexados...');
      }
    },
    onError: (error) => {
      toast.error(`Erro no upload: ${error.message}`);
    },
  });

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploading(true);
    try {
      for (const file of acceptedFiles) {
        // Validar tamanho (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`Arquivo ${file.name} excede 10MB`);
          continue;
        }

        // Validar tipo
        const validTypes = ["application/pdf", "text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
        if (!validTypes.includes(file.type)) {
          toast.error(`Tipo de arquivo ${file.type} não suportado`);
          continue;
        }

        // Converter arquivo para base64
        const fileContent = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        // Upload via tRPC
        toast.info(`Enviando ${file.name}...`);
        await uploadMutation.mutateAsync({
          knowledgeBaseId: kbId,
          fileName: file.name,
          fileContent,
          fileType: file.type,
        });
      }
      
      utils.knowledge.list.invalidate();
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  }, [kbId, uploadMutation, utils]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: uploading,
  });

  const handleDelete = async (docId: number) => {
    if (!confirm("Tem certeza que deseja remover este documento?")) return;
    
    try {
      // Placeholder - substituir por mutation real
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success("Documento removido com sucesso!");
      utils.knowledge.list.invalidate();
    } catch (error) {
      toast.error("Erro ao remover documento");
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "indexed":
        return <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Indexado</Badge>;
      case "processing":
        return <Badge variant="secondary" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Processando</Badge>;
      case "error":
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" /> Erro</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/knowledge">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Documentos da Knowledge Base</h1>
            <p className="text-muted-foreground mt-2">
              Faça upload e gerencie documentos para RAG
            </p>
          </div>
        </div>

        {/* Upload Area */}
        <Card>
          <CardHeader>
            <CardTitle>Upload de Documentos</CardTitle>
            <CardDescription>
              Arraste arquivos ou clique para selecionar. Formatos suportados: PDF, TXT, DOCX (máx. 10MB)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
              } ${uploading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <input {...getInputProps()} />
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              {isDragActive ? (
                <p className="text-lg font-medium">Solte os arquivos aqui...</p>
              ) : uploading ? (
                <div className="space-y-2">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  <p className="text-lg font-medium">Fazendo upload...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-lg font-medium">Arraste arquivos ou clique para selecionar</p>
                  <p className="text-sm text-muted-foreground">PDF, TXT, DOCX • Máximo 10MB por arquivo</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Documents List */}
        <Card>
          <CardHeader>
            <CardTitle>Documentos ({documents.length})</CardTitle>
            <CardDescription>
              Documentos indexados e disponíveis para retrieval
            </CardDescription>
          </CardHeader>
          <CardContent>
            {documents.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum documento enviado ainda</p>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <File className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{doc.name}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span>{formatBytes(doc.size)}</span>
                          <span>•</span>
                          <span>{doc.chunks} chunks</span>
                          <span>•</span>
                          <span>{doc.uploadedAt.toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(doc.status)}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(doc.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-base">Como funciona o chunking?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              Os documentos são automaticamente divididos em <strong>chunks</strong> (pedaços) de texto para otimizar o retrieval.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Cada chunk tem aproximadamente 500-1000 tokens</li>
              <li>Chunks são indexados com embeddings vetoriais</li>
              <li>Durante retrieval, os chunks mais relevantes são recuperados</li>
              <li>O modelo usa os chunks como contexto para gerar respostas</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
