

"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send, Mic, Paperclip, X, FileText, Copy, Award, Zap } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Message } from "@/lib/types";
import { casualChatResponse } from "@/ai/flows/casual-chat-response";
import { useAuth, useCollection, useMemoFirebase, useDoc, setDocumentNonBlocking } from "@/firebase";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { getFirestore, collection, query, orderBy, Timestamp, getDocs, doc, getDoc, arrayUnion } from "firebase/firestore";
import { useUser } from "@/firebase/provider";
import { useConversations } from "@/lib/conversation-provider";
import { generateConversationTitle } from "@/ai/flows/generate-conversation-title";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { signInAnonymously } from "firebase/auth";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { motion } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";
import PinkeLogo from "@/components/PinkeLogo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent } from "@/components/ui/card";
import { Onboarding } from "@/components/Onboarding";


interface UserProfileData {
  name: string;
  email: string;
  photoURL?: string;
  uploadTimestamps?: Timestamp[];
  isVerified?: boolean;
}

type ConversationMode = 'casual' | 'estudos' | 'negocios';

const iceBreakers: { label: string, mode: ConversationMode }[] = [
  { label: "estudos", mode: "estudos" },
  { label: "negocios", mode: "negocios" },
  { label: "casual", mode: "casual" },
];

function fileToDataUri(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
}

export default function Home() {
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [glowColor, setGlowColor] = useState('hsl(204, 90%, 70%)');
  const [titleGlowColor, setTitleGlowColor] = useState('hsl(204, 90%, 60%)');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [conversationMode, setConversationMode] = useState<ConversationMode>('casual');
  const [isThinking, setIsThinking] = useState(false);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const [showUpgradeDetails, setShowUpgradeDetails] = useState(false);


  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const auth = useAuth();
  const firestore = getFirestore();
  const { user, isUserLoading } = useUser();
  const { currentConversation, setCurrentConversation } = useConversations();

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile } = useDoc<UserProfileData>(userDocRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
        signInAnonymously(auth);
    }
  }, [isUserLoading, user, auth, firestore]);
  
  useEffect(() => {
    const glowInterval = setInterval(() => {
      const hue = Math.floor(Math.random() * 360);
      setTitleGlowColor(`hsl(${hue}, 100%, 60%)`);
    }, 2000);
    return () => clearInterval(glowInterval);
  }, []);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'pt-BR';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            setInput(prev => prev + event.results[i][0].transcript);
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        if (event.error !== 'aborted' && event.error !== 'no-speech') {
            console.error("Speech recognition error", event.error);
            toast({
                variant: "destructive",
                title: "Erro no reconhecimento de voz",
                description: event.error,
            });
        }
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };

    } else {
      console.warn("Speech Recognition not supported in this browser.");
    }
  }, [toast]);


  const messagesQuery = useMemoFirebase(() => {
    if (!user || user.isAnonymous || !currentConversation) return null;
    return query(
      collection(
        firestore,
        "users",
        user.uid,
        "conversations",
        currentConversation.id,
        "messages"
      ),
      orderBy("timestamp", "asc")
    );
  }, [user, currentConversation, firestore]);

  const { data: firestoreMessages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);

  const messages = user?.isAnonymous ? localMessages : firestoreMessages;

  useEffect(() => {
    if (!currentConversation) {
      setLocalMessages([]);
      setConversationMode('casual'); // Reset mode for new conversations
    }
  }, [currentConversation]);

  const sendMessage = async (messageContent: string, file: File | null) => {
    if ((!messageContent.trim() && !file) || !user) return;
  
    setIsThinking(true);
    setShowUpgradePrompt(false);

    let fileDataUri: string | undefined = undefined;
    if (file) {
        try {
            fileDataUri = await fileToDataUri(file);
        } catch (error) {
            console.error("Error converting file to data URI:", error);
            toast({
                variant: "destructive",
                title: "Erro ao processar arquivo",
                description: "Não foi possível ler o arquivo.",
            });
            setIsThinking(false);
            return;
        }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageContent,
      timestamp: Timestamp.now(),
      imageUrl: file?.type.startsWith('image/') ? fileDataUri : undefined,
      fileName: file && !file.type.startsWith('image/') ? file.name : undefined,
    };
  
    const updatedMessages = [...(messages || []), userMessage];
    if (user.isAnonymous) {
      setLocalMessages(updatedMessages);
    }
  
    if (user.isAnonymous) {
      const history = updatedMessages.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content }));
      const { response, isDocument } = await casualChatResponse({
        message: messageContent,
        fileDataUri: fileDataUri,
        history,
        userName: userProfile?.name,
        mode: conversationMode,
      });
      setIsThinking(false);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
        timestamp: Timestamp.now(),
        isDocument: isDocument,
      };
      setLocalMessages(prev => [...prev, assistantMessage]);
      return;
    }
  
    let conversationId = currentConversation?.id;
    let isNewConversation = !conversationId;
  
    if (isNewConversation) {
      const newConversationRef = await addDocumentNonBlocking(
        collection(firestore, "users", user.uid, "conversations"),
        { startTime: Timestamp.now(), userId: user.uid, mode: conversationMode }
      );
      conversationId = newConversationRef.id;
      setCurrentConversation({ id: conversationId, startTime: Timestamp.now(), userId: user.uid, mode: conversationMode });
    }
  
    if (!conversationId) {
      setIsThinking(false);
      return;
    }
  
    const { id, ...messageData } = userMessage;

    const firestoreMessageData = Object.fromEntries(
        Object.entries(messageData).filter(([, v]) => v !== undefined)
    );

    await addDocumentNonBlocking(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      firestoreMessageData
    );
  
    if (isNewConversation) {
      const { title } = await generateConversationTitle({ message: messageContent || "Arquivo" });
      const conversationRef = doc(firestore, "users", user.uid, "conversations", conversationId);
      setDocumentNonBlocking(conversationRef, { title }, { merge: true });
      setCurrentConversation(prev => prev ? { ...prev, title } : null);
    }

    if (file) {
      const userRef = doc(firestore, "users", user.uid);
      setDocumentNonBlocking(userRef, { uploadTimestamps: arrayUnion(Timestamp.now()) }, { merge: true });
    }
  
    const historyQuery = query(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      orderBy("timestamp", "asc")
    );
    const historySnapshot = await getDocs(historyQuery);
    const history = historySnapshot.docs.map(doc => doc.data() as Omit<Message, 'id'>);
  
    const { response, isDocument } = await casualChatResponse({
      message: messageContent,
      fileDataUri: fileDataUri,
      history: history.map(h => ({ role: h.role, content: h.content })),
      userName: userProfile?.name,
      mode: currentConversation?.mode || conversationMode,
    });
    
    setIsThinking(false);
  
    const assistantMessage: Omit<Message, "id"> = {
      role: "assistant",
      content: response,
      timestamp: Timestamp.now(),
      isDocument: isDocument,
    };
  
    await addDocumentNonBlocking(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      assistantMessage
    );
  };


  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() && !selectedFile || !user) return;
    
    const tempInput = input;
    const tempFile = selectedFile;
    const tempPreviewUrl = previewUrl;

    setInput("");
    setSelectedFile(null);
    setPreviewUrl(null);

    const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: tempInput,
        timestamp: Timestamp.now(),
        imageUrl: tempFile?.type.startsWith('image/') ? tempPreviewUrl || undefined : undefined,
        fileName: tempFile && !tempFile.type.startsWith('image/') ? tempFile.name : undefined,
    };
    
    // Optimistic UI update
    if (user.isAnonymous) {
        setLocalMessages(prev => [...prev, userMessage]);
    } else if (currentConversation) {
        // This is tricky because we don't want to write to the cache of useCollection directly
        // For now, we rely on the Firestore roundtrip to update the UI
    }
    
    await sendMessage(tempInput, tempFile);
  };

  const handleIceBreakerClick = async (iceBreaker: {label: string, mode: ConversationMode}) => {
    setConversationMode(iceBreaker.mode);
    setInput("");
    setSelectedFile(null);
    setPreviewUrl(null);
    await sendMessage(iceBreaker.label, null);
  };

  const handleVoiceClick = () => {
    if (input.trim() || selectedFile) {
      formRef.current?.requestSubmit();
      return;
    }
    
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
        router.push('/voice');
    }
  };
  

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    const hue = Math.floor(Math.random() * 360);
    const saturation = 100;
    const lightness = 40;
    setGlowColor(`hsl(${hue}, ${saturation}%, ${lightness}%)`);
  }

  const handleAttachmentClick = async () => {
    if (!user || isUserLoading) return;
    setShowUpgradePrompt(false);

    if (user.isAnonymous) {
        router.push('/signup');
        toast({
            title: 'Crie uma conta para continuar',
            description: 'Você precisa de uma conta para enviar arquivos.',
        });
        return;
    }

    const userRef = doc(firestore, "users", user.uid);
    const userSnap = await getDoc(userRef);
    const userData = userSnap.data() as UserProfileData;

    if (user.email !== 'brunomuhacha97@gmail.com' && !userData.isVerified) {
      const uploadTimestamps = userData.uploadTimestamps || [];
      const tenHoursAgo = Timestamp.fromMillis(Date.now() - 10 * 60 * 60 * 1000);

      const recentUploads = uploadTimestamps.filter(ts => ts > tenHoursAgo);

      if (recentUploads.length >= 3) {
        setShowUpgradePrompt(true);
        return;
      }
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isDocument = file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

      if (isImage) {
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else if (isDocument) {
        setSelectedFile(file);
        setPreviewUrl(null); 
      } else {
        toast({
            variant: "destructive",
            title: "Arquivo não suportado",
            description: "Por favor, selecione um arquivo de imagem, PDF ou Word.",
        });
      }
      event.target.value = '';
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Texto copiado!",
      description: "A resposta da Pinke foi copiada para sua área de transferência.",
    });
  };

  const handleUpgrade = () => {
    const message = encodeURIComponent("Olá, gostaria de fazer o upgrade do meu plano na Pinke AI.");
    window.open(`https://wa.me/258841744906?text=${message}`, '_blank');
    setShowUpgradeDetails(false);
    setShowUpgradePrompt(false);
  };


  useEffect(() => {
    const scrollViewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (scrollViewport) {
      scrollViewport.scrollTop = scrollViewport.scrollHeight;
    }
  }, [messages, isThinking]);
  

  return (
    <>
      <Onboarding />
      <header className="p-4 md:p-5 border-b border-border/30 flex items-center justify-between backdrop-blur-md bg-background/40 shadow-sm z-10">
        <div className="flex-1 md:ml-0 ml-12">
          <motion.h1
            className="text-2xl md:text-3xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
          >
            Pinke
          </motion.h1>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted-foreground italic hidden md:block">Converse com a IA que brilha com você 🌌</p>
        </div>
      </header>

      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <ScrollArea className="flex-1 -mr-4 pr-4 hide-scrollbar" ref={scrollAreaRef}>
          <div className="flex flex-col gap-6">
          {(messages || []).map((message) => (
              <motion.div
                key={message.id}
                className={`flex items-start gap-3 group ${
                  message.role === "user" ? "justify-end" : ""
                }`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                {message.role === "assistant" && (
                  <Avatar className="w-9 h-9 shadow-md flex-shrink-0">
                     <div className="w-full h-full flex items-center justify-center rounded-full bg-gradient-to-br from-pink-500/10 to-purple-500/10">
                        <PinkeLogo className="w-9 h-9" />
                      </div>
                  </Avatar>
                )}
                <div
                  className={`max-w-xl p-4 rounded-3xl shadow-lg transition-all duration-300 flex flex-col gap-2 relative ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-lg"
                      : "bg-secondary text-secondary-foreground rounded-bl-lg"
                  }`}
                >
                   {message.imageUrl && (
                     <div className="relative aspect-square rounded-lg overflow-hidden max-w-xs">
                        <Image
                            src={message.imageUrl}
                            alt="Conteúdo da imagem"
                            layout="fill"
                            objectFit="cover"
                        />
                    </div>
                  )}
                  {message.fileName && !message.imageUrl && (
                    <div className="flex items-center gap-2 p-2 bg-black/10 rounded-md">
                        <FileText className="w-6 h-6 shrink-0"/>
                        <span className="truncate text-sm">{message.fileName}</span>
                    </div>
                  )}
                  {message.content && (
                    <MarkdownRenderer content={message.content} isDocument={message.isDocument} />
                  )}
                   {message.role === 'assistant' && message.content && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute -bottom-4 right-2 w-8 h-8 rounded-full bg-muted/50 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleCopy(message.content)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                {message.role === "user" && (
                  <Avatar className="w-9 h-9 shadow-md flex-shrink-0">
                    <AvatarImage src={userProfile?.photoURL} alt={userProfile?.name} />
                    <AvatarFallback>{userProfile?.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                  </Avatar>
                )}
              </motion.div>
            ))}
             {isThinking && (
              <motion.div 
                className="flex items-start gap-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Avatar className="w-9 h-9 shadow-md flex-shrink-0">
                    <div className="w-full h-full flex items-center justify-center rounded-full bg-gradient-to-br from-pink-500/10 to-purple-500/10">
                        <PinkeLogo className="w-9 h-9" />
                    </div>
                </Avatar>
                <div className="bg-secondary text-secondary-foreground p-4 rounded-3xl rounded-bl-lg max-w-lg shadow-lg">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </motion.div>
            )}
             {isLoadingMessages && !messages && (
              <div className="flex items-center justify-center flex-1">
                <p>Carregando mensagens...</p>
              </div>
            )}
            {!currentConversation && (!messages || messages.length === 0) && !isThinking && (
               <div className="flex flex-col items-center justify-center flex-1 text-center h-full pt-16">
                <motion.div 
                    className="p-6 bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 rounded-full mb-6 shadow-2xl"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1, y: [0, -15, 0] }}
                    transition={{
                        scale: { delay: 0.2, duration: 0.5, type: 'spring' },
                        y: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' }
                    }}
                >
                  <div className="w-20 h-20">
                    <PinkeLogo />
                  </div>
                </motion.div>
                <h2 className="text-3xl font-bold">Olá! Eu sou a Pinke.</h2>
                <p className="text-muted-foreground mt-2">Selecione um modo ou inicie uma nova conversa.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      <div className="p-4 border-t border-border/30 bg-background/50 backdrop-blur-md">
          {showUpgradePrompt && (
            <motion.div initial={{y: 50, opacity: 0}} animate={{y: 0, opacity: 1}}>
              <Card className="mb-4 bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-blue-500/10 border-primary/20">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/20 rounded-full">
                      <Award className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">Atingiu o limite de uploads.</h4>
                      <p className="text-sm text-muted-foreground">Faça o upgrade para continuar enviando arquivos.</p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => setShowUpgradeDetails(true)}>
                    Fazer Upgrade
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
          {(!messages || messages.length === 0) && !isThinking && (
             <div className="mb-4 flex flex-row gap-2 overflow-x-auto pb-2">
                {iceBreakers.map((q) => (
                  <Button
                    key={q.mode}
                    variant="outline"
                    className="flex-shrink-0"
                    onClick={() => handleIceBreakerClick(q)}
                    disabled={!user || isUserLoading}
                  >
                    {q.label}
                  </Button>
                ))}
              </div>
          )}
          {selectedFile && (
            <div className="mb-4 relative max-w-xs bg-muted/50 p-2 rounded-lg border border-border/50">
                {previewUrl ? (
                    <div className="relative w-24 h-24">
                        <Image src={previewUrl} alt="Pré-visualização" layout="fill" objectFit="cover" className="rounded-md" />
                    </div>
                ) : (
                    <div className="flex items-center gap-2 p-2">
                        <FileText className="w-6 h-6 shrink-0 text-muted-foreground"/>
                        <span className="truncate text-sm text-muted-foreground">{selectedFile.name}</span>
                    </div>
                )}
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-destructive/80 hover:bg-destructive text-destructive-foreground backdrop-blur-sm"
                    onClick={removeSelectedFile}
                >
                    <X className="w-4 h-4" />
                </Button>
            </div>
          )}
          <form onSubmit={handleSubmit} className="relative flex items-center gap-3" ref={formRef}>
            <Button
                type="button"
                size="icon"
                variant="ghost"
                className="rounded-full w-10 h-10 hover:bg-primary/10 transition-all"
                onClick={handleAttachmentClick}
                disabled={isUserLoading || isThinking}
                >
                <Paperclip className="w-5 h-5 text-primary" />
                <span className="sr-only">Anexar arquivo</span>
            </Button>
             <Input
              value={input}
              onChange={handleInputChange}
              placeholder={isRecording ? "Ouvindo..." : (isThinking ? "Pinke está pensando..." : "Digite sua mensagem...")}
              className="flex-1 h-12 px-5 rounded-full bg-muted/40 border-none shadow-inner focus-visible:ring-2 focus-visible:ring-primary/50 transition-all text-sm"
              style={{
                boxShadow: `0 0 12px ${glowColor}`,
              }}
              disabled={!user || isUserLoading || isThinking}
            />
             <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            />
            <motion.button
              type="button"
              className={`w-10 h-10 flex items-center justify-center rounded-full bg-primary hover:bg-primary/90 shadow-lg transition-colors ${isRecording ? 'animate-pulse' : ''}`}
              onClick={handleVoiceClick}
              disabled={!user || isUserLoading || isThinking}
              whileTap={{ scale: 0.9 }}
              style={{
                boxShadow: `0 0 15px ${glowColor}`,
              }}
            >
              {(input.trim() || selectedFile) ? <Send className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
            </motion.button>
          </form>
        </div>

        <AlertDialog open={showUpgradeDetails} onOpenChange={setShowUpgradeDetails}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <div className="flex justify-center mb-4">
                    <div className="p-3 bg-primary/20 rounded-full">
                        <Zap className="w-8 h-8 text-primary" />
                    </div>
                </div>
                <AlertDialogTitle className="text-center text-2xl">Faça o Upgrade para o Plano Premium</AlertDialogTitle>
                <AlertDialogDescription className="text-center">
                    Libere todo o potencial da Pinke com uploads ilimitados e suporte prioritário.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="text-center my-4">
                    <p className="text-4xl font-bold">50 MZN<span className="text-lg font-normal text-muted-foreground">/mês</span></p>
                </div>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleUpgrade}>
                    Pagar com WhatsApp
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
