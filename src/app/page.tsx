"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, Send, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Chat</h1>
          <p className="text-sm text-muted-foreground">Converse com a Zanaya AI</p>
        </div>
      </header>
      <div className="flex-1 flex flex-col gap-4 p-4">
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-4 pr-4">
            <div className="flex items-start gap-4">
              <Avatar className="w-8 h-8">
                <AvatarImage src="https://github.com/shadcn.png" alt="User" />
                <AvatarFallback>U</AvatarFallback>
              </Avatar>
              <div className="bg-primary text-primary-foreground p-3 rounded-lg max-w-lg shadow-md">
                <p>Olá! Qual é a previsão do tempo para amanhã?</p>
              </div>
            </div>
            <div className="flex items-start gap-4 justify-end">
               <div className="bg-secondary text-secondary-foreground p-3 rounded-lg max-w-lg shadow-md">
                <p>Claro! Para qual cidade você gostaria de saber a previsão?</p>
              </div>
              <Avatar className="w-8 h-8">
                <AvatarFallback>
                  <Bot className="w-5 h-5"/>
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </ScrollArea>
        <div className="mt-auto">
           <form className="relative">
            <Input
              placeholder="Digite sua mensagem..."
              className="w-full h-12 pr-14 rounded-full bg-muted focus-visible:ring-primary"
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full w-10 h-10 bg-primary hover:bg-primary/90"
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
