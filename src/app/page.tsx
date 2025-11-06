
"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send, Mic, Paperclip, X, FileText } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Message } from "@/lib/types";
import { casualChatResponse } from "@/ai/flows/casual-chat-response";
import { useAuth, useCollection, useMemoFirebase, useDoc, setDocumentNonBlocking } from "@/firebase";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { getFirestore, collection, query, orderBy, Timestamp, getDocs, doc } from "firebase/firestore";
import { useUser } from "@/firebase/provider";
import { useConversations } from "@/lib/conversation-provider";
import { generateConversationTitle } from "@/ai/flows/generate-conversation-title";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { signInAnonymously } from "firebase/auth";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface UserProfileData {
  name: string;
  email: string;
  photoURL?: string;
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
  const [glowColor, setGlowColor] = useState('hsl(310, 100%, 70%)');
  const [titleGlowColor, setTitleGlowColor] = useState('hsl(310, 100%, 40%)');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [conversationMode, setConversationMode] = useState<ConversationMode>('casual');
  const [isThinking, setIsThinking] = useState(false);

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
        signInAnonymously(auth).then(userCredential => {
            const user = userCredential.user;
            const userDocRef = doc(firestore, 'users', user.uid);
            setDocumentNonBlocking(userDocRef, {
                id: user.uid,
                name: "Anônimo",
                email: "anonimo@example.com"
            }, { merge: true });
        });
    }
  }, [isUserLoading, user, auth, firestore]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      const hue = Math.floor(Math.random() * 360);
      const saturation = 100;
      const lightness = 40; // Adjusted for more vibrant color
      setTitleGlowColor(`hsl(${hue}, ${saturation}%, ${lightness}%)`);
    }, 1000); // 1Hz

    return () => clearInterval(interval);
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

    let photoDataUri: string | undefined = undefined;
    let isImage = file?.type.startsWith('image/');
    let fileName = file && !isImage ? file.name : undefined;
    let finalMessageContent = messageContent;

    if (file && isImage) {
        try {
            photoDataUri = await fileToDataUri(file);
        } catch (error) {
            console.error("Error converting file to data URI:", error);
            toast({
                variant: "destructive",
                title: "Erro ao processar imagem",
                description: "Não foi possível ler o arquivo de imagem.",
            });
            setIsThinking(false);
            return;
        }
    } else if (file && !isImage) {
      // If there is no text content, use the filename as the content.
      // This gives the AI context about the file.
      if (!finalMessageContent.trim()) {
        finalMessageContent = `O usuário anexou um arquivo chamado '${file.name}'. Descreva o conteúdo do arquivo se precisar de ajuda para analisá-lo.`;
      } else {
        finalMessageContent += ` (Anexo: ${file.name})`;
      }
    }


    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: finalMessageContent,
      timestamp: Timestamp.now(),
      imageUrl: isImage ? photoDataUri : undefined,
      fileName: fileName,
    };
  
    // Optimistically update UI
    const updatedMessages = [...(messages || []), userMessage];
    if (user.isAnonymous) {
      setLocalMessages(updatedMessages);
    }
  
    if (user.isAnonymous) {
      const history = updatedMessages.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content }));
      const { response } = await casualChatResponse({
        message: finalMessageContent,
        photoDataUri: photoDataUri,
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
      };
      setLocalMessages(prev => [...prev, assistantMessage]);
      return;
    }
  
    // --- Authenticated user logic ---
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
  
    // Add user message to Firestore
    const messageData: Omit<Message, 'id'> = {
      role: userMessage.role,
      content: userMessage.content,
      timestamp: userMessage.timestamp,
    };
    if (userMessage.imageUrl) {
        messageData.imageUrl = userMessage.imageUrl;
    }
    if (userMessage.fileName) {
        messageData.fileName = userMessage.fileName;
    }
    await addDocumentNonBlocking(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      messageData
    );
  
    if (isNewConversation) {
      const { title } = await generateConversationTitle({ message: finalMessageContent || "Arquivo" });
      const conversationRef = doc(firestore, "users", user.uid, "conversations", conversationId);
      setDocumentNonBlocking(conversationRef, { title }, { merge: true });
      setCurrentConversation(prev => prev ? { ...prev, title } : null);
    }
  
    // Fetch updated history for AI
    const historyQuery = query(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      orderBy("timestamp", "asc")
    );
    const historySnapshot = await getDocs(historyQuery);
    const history = historySnapshot.docs.map(doc => doc.data() as Omit<Message, 'id'>);
  
    const { response } = await casualChatResponse({
      message: finalMessageContent,
      photoDataUri: photoDataUri,
      history: history.map(h => ({ role: h.role, content: h.content })),
      userName: userProfile?.name,
      mode: currentConversation?.mode || conversationMode,
    });
    
    setIsThinking(false);
  
    const assistantMessage: Omit<Message, "id"> = {
      role: "assistant",
      content: response,
      timestamp: Timestamp.now(),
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

    setInput("");
    setSelectedFile(null);
    setPreviewUrl(null);
    
    await sendMessage(tempInput, tempFile);
  };

  const handleIceBreakerClick = async (iceBreaker: {label: string, mode: ConversationMode}) => {
    setConversationMode(iceBreaker.mode);
    // Clear out input and file before sending.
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

  const handleAttachmentClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith('image/');
      const isDocument = file.type === 'application/pdf' || file.type.includes('word');

      if (isImage) {
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else if (isDocument) {
        setSelectedFile(file);
        setPreviewUrl(null); // No image preview for documents
      } else {
        toast({
            variant: "destructive",
            title: "Arquivo não suportado",
            description: "Por favor, selecione um arquivo de imagem, PDF ou Word.",
        });
      }
      // Reset file input value to allow selecting the same file again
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

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('div');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, isThinking]);
  

  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="p-4 border-b border-border flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold text-foreground transition-all duration-1000" style={{ textShadow: `0 0 15px ${titleGlowColor}` }}>Pinke</h1>
            <p className="text-sm text-muted-foreground">Converse com a Pinke AI</p>
        </div>
        <SidebarTrigger className="md:hidden" />
      </header>
      <div className="flex-1 flex flex-col gap-4 p-4 overflow-hidden">
        <ScrollArea className="flex-1" ref={scrollAreaRef}>
          <div className="flex flex-col gap-4 pr-4">
            {(messages || []).map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-4 ${
                  message.role === "user" ? "justify-end" : ""
                }`}
              >
                {message.role === "assistant" && (
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-primary/20 text-primary rounded-full">
                      <Sparkles className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`break-words ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground"
                  } p-3 rounded-2xl max-w-lg shadow-md flex flex-col gap-2`}
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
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
                  {message.fileName && (
                    <div className="flex items-center gap-2 p-2 bg-black/10 rounded-md">
                        <FileText className="w-6 h-6 shrink-0"/>
                        <span className="truncate text-sm">{message.fileName}</span>
                    </div>
                  )}
                  {message.content && (
                    message.role === 'assistant' ? (
                        <MarkdownRenderer content={message.content} />
                    ) : (
                        <p>{message.content}</p>
                    )
                  )}
                </div>
                {message.role === "user" && (
                  <Avatar className="w-8 h-8">
                    <AvatarImage
                      src={userProfile?.photoURL}
                      alt={userProfile?.name}
                    />
                    <AvatarFallback>{userProfile?.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
             {isThinking && (
              <div className="flex items-start gap-4">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-primary/20 text-primary rounded-full">
                    <Sparkles className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-secondary text-secondary-foreground p-3 rounded-2xl max-w-lg shadow-md">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
             {isLoadingMessages && !messages && (
              <div className="flex items-center justify-center flex-1">
                <p>Carregando mensagens...</p>
              </div>
            )}
            {!isLoadingMessages && (!messages || messages.length === 0) && currentConversation && !isThinking && (
              <div className="flex items-center justify-center flex-1 text-center">
                <p>Este é o começo da sua conversa. <br/> Envie uma mensagem para começar.</p>
              </div>
            )}
            {!currentConversation && (!messages || messages.length === 0) && !isThinking && (
               <div className="flex flex-col items-center justify-center flex-1 text-center h-full">
                <div className="p-6 bg-secondary rounded-full mb-4">
                  <Sparkles className="w-12 h-12 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">Olá! Eu sou a Pinke.</h2>
                <p className="text-muted-foreground">Selecione um modo ou inicie uma nova conversa.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
      <div className="p-4 pt-0">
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
            <div className="mb-4 relative max-w-xs">
                {previewUrl ? (
                    <div className="relative w-24 h-24">
                        <Image src={previewUrl} alt="Pré-visualização" layout="fill" objectFit="cover" className="rounded-lg" />
                    </div>
                ) : (
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md border">
                        <FileText className="w-6 h-6 shrink-0 text-muted-foreground"/>
                        <span className="truncate text-sm text-muted-foreground">{selectedFile.name}</span>
                    </div>
                )}
                <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full"
                    onClick={removeSelectedFile}
                >
                    <X className="w-4 h-4" />
                </Button>
            </div>
          )}
          <form onSubmit={handleSubmit} className="relative" ref={formRef}>
            <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full w-10 h-10 hover:bg-primary/10"
                onClick={handleAttachmentClick}
                disabled={!user || isUserLoading || isThinking}
                >
                <Paperclip className="w-5 h-5 text-primary" />
                <span className="sr-only">Anexar arquivo</span>
            </Button>
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder={isRecording ? "Ouvindo..." : (isThinking ? "Pinke está pensando..." : "Digite sua mensagem...")}
              className="w-full h-12 pl-14 pr-14 rounded-full bg-muted focus-visible:ring-primary focus-visible:ring-2 transition-shadow duration-300"
              style={{
                boxShadow: `0 0 15px ${glowColor}`,
              }}
              disabled={!user || isUserLoading || isThinking}
            />
             <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            />
            <Button
              type="button"
              size="icon"
              className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full w-10 h-10 bg-primary hover:bg-primary/90 transition-all duration-300 ${isRecording ? 'animate-pulse' : ''}`}
              style={{
                boxShadow: `0 0 15px ${glowColor}`,
              }}
              onClick={handleVoiceClick}
              disabled={!user || isUserLoading || isThinking}
            >
              {(input.trim() || selectedFile) ? <Send className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>
          </form>
        </div>
    </div>
  );
}
