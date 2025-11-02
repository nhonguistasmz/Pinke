"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, Send, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col h-screen">
      <header className="p-4 border-b">
        <h1 className="text-2xl font-bold">Zanaya</h1>
        <p className="text-muted-foreground">Sua assistente de IA amigável e casual</p>
      </header>
      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-4">
            <Avatar>
              <AvatarImage src="https://github.com/shadcn.png" alt="User" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
            <div className="bg-primary text-primary-foreground p-3 rounded-lg max-w-lg">
              <p>Olá! Qual é a previsão do tempo para amanhã?</p>
            </div>
          </div>
          <div className="flex items-start gap-4 justify-end">
             <div className="bg-muted p-3 rounded-lg max-w-lg">
              <p>Claro! Para qual cidade você gostaria de saber a previsão?</p>
            </div>
            <Avatar>
              <AvatarFallback>
                <Bot />
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </main>
      <footer className="p-4 border-t">
        <form className="relative">
          <Input
            placeholder="Digite sua mensagem..."
            className="w-full h-12 pr-12 rounded-full"
          />
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2"
          >
            <Send />
          </Button>
        </form>
      </footer>
    </div>
  );
}
