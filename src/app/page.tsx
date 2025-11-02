"use client";

import { useState, useRef, useEffect, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Message } from "@/lib/types";
import { casualChatResponse } from "@/ai/flows/casual-chat-response";
import { useAuth, useCollection, useFirestore, useUser, useMemoFirebase } from "@/firebase";
import { initiateAnonymousSignIn, addDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, Timestamp } from "firebase/firestore";
import { useCurrentConversation } from "@/lib/conversations";

export default function Home() {
  const [input, setInput] = useState("");
  const [glowColor, setGlowColor] = useState('hsl(var(--primary))');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { currentConversation, setCurrentConversation } = useCurrentConversation();

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  const messagesQuery = useMemoFirebase(() => {
    if (!user || !currentConversation) return null;
    return query(
      collection(
        firestore,
        "users",
        user.uid,
        "conversations",
        currentConversation.id,
        "messages"
      ),
      orderBy("timestamp", "desc")
    );
  }, [user, currentConversation, firestore]);

  const { data: messages, isLoading: isLoadingMessages } = useCollection<Message>(messagesQuery);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    let conversationId = currentConversation?.id;

    const userMessage: Omit<Message, "id"> = {
      role: "user",
      content: input,
      timestamp: Timestamp.now(),
    };

    if (!conversationId) {
      const newConversationRef = await addDocumentNonBlocking(
        collection(firestore, "users", user.uid, "conversations"),
        {
          startTime: Timestamp.now(),
          userId: user.uid,
        }
      );
      conversationId = newConversationRef.id;
      setCurrentConversation({ id: conversationId });
    }

    await addDocumentNonBlocking(
      collection(firestore, "users", user.uid, "conversations", conversationId, "messages"),
      userMessage
    );

    setInput("");

    const { response } = await casualChatResponse({ message: input });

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    const hue = Math.floor(Math.random() * 360);
    setGlowColor(`hsl(${hue}, 100%, 70%)`);
  }

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pinke</h1>
          <p className="text-sm text-muted-foreground">Converse com a Pinke AI</p>
        </div>
      </header>
      <div className="flex-1 flex flex-col gap-4 p-4">
        <ScrollArea className="flex-1" ref={scrollAreaRef}>
          <div className="flex flex-col-reverse gap-4 pr-4">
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
                  className={`${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground"
                  } p-3 rounded-full max-w-lg shadow-md`}
                >
                  <p>{message.content}</p>
                </div>
                {message.role === "user" && (
                  <Avatar className="w-8 h-8">
                    <AvatarImage
                      src="https://github.com/shadcn.png"
                      alt="User"
                    />
                    <AvatarFallback>U</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="mt-auto">
          <form onSubmit={handleSubmit} className="relative">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Digite sua mensagem..."
              className="w-full h-12 pr-14 rounded-full bg-muted focus-visible:ring-primary focus-visible:ring-2 transition-shadow duration-300"
              style={{
                boxShadow: `0 0 15px ${glowColor}`,
              }}
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full w-10 h-10 bg-primary hover:bg-primary/90 transition-all duration-300"
              style={{
                boxShadow: `0 0 15px ${glowColor}`,
              }}
              disabled={!input.trim()}
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
