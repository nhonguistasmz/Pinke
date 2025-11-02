"use client";

import { casualChatResponse } from '@/ai/flows/casual-chat-response';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { Message } from '@/lib/types';
import { SendHorizonal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ChatMessage } from './chat-message';
import { ZanayaAvatar } from './zanaya-avatar';

function TypingIndicator() {
  return (
    <div className="flex animate-in fade-in-0 items-start gap-4 justify-start">
      <ZanayaAvatar className="h-8 w-8" />
      <div className="rounded-lg bg-card px-4 py-3 shadow-md">
        <div className="flex items-center justify-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:-0.3s]" />
          <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:-0.15s]" />
          <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export default function ZanayaChat() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init1',
      role: 'assistant',
      content: 'Fala ai chefia! O que você quer?',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await casualChatResponse({ message: input });
      const aiMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.response,
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error calling AI:', error);
      toast({
        variant: 'destructive',
        title: 'Opa, algo deu errado.',
        description: 'Não consegui responder agora. Tente novamente mais tarde.',
      });
      // Rollback the user message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== userMessage.id));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full h-full max-h-[80vh] flex flex-col shadow-2xl bg-card border-border">
      <CardHeader className="flex flex-row items-center gap-4 border-b p-4">
        <ZanayaAvatar />
        <CardTitle className="text-xl font-bold tracking-tight">Zanaya AI</CardTitle>
      </CardHeader>
      <CardContent ref={scrollAreaRef} className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isLoading && <TypingIndicator />}
        </div>
      </CardContent>
      <CardFooter className="border-t p-4 bg-background">
        <form
          onSubmit={handleSubmit}
          className="flex w-full items-center gap-3"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Mande uma mensagem..."
            className="flex-1 bg-input border-border focus:ring-ring focus:ring-2"
            disabled={isLoading}
            autoFocus
          />
          <Button
            type="submit"
            size="icon"
            disabled={isLoading || !input.trim()}
            aria-label="Enviar mensagem"
            className="bg-primary hover:bg-primary/90"
          >
            <SendHorizonal />
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
