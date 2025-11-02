"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bot,
  Code,
  Lightbulb,
  Mic,
  Newspaper,
  Search,
  Sparkles,
} from "lucide-react";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-2xl flex flex-col items-center gap-6">
        <div className="flex items-center gap-2">
          <Bot size={36} />
          <h1 className="text-4xl font-bold">Grok</h1>
        </div>
        <div className="w-full">
          <form className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="O que você quer saber?"
              className="w-full h-14 pl-12 pr-32 rounded-full text-base"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <Select defaultValue="especialista">
                <SelectTrigger className="w-auto bg-transparent border-none shadow-none text-base font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="especialista">
                    <div className="flex items-center gap-2">
                      <Lightbulb size={16} />
                      <span>Especialista</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="casual">
                    <div className="flex items-center gap-2">
                      <Bot size={16} />
                      <span>Casual</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="default"
                size="icon"
                className="rounded-full w-10 h-10"
              >
                <Mic size={20} />
              </Button>
            </div>
          </form>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="outline" className="rounded-full">
            <Sparkles className="mr-2" />
            DeepSearch
          </Button>
          <Button variant="outline" className="rounded-full">
            <Newspaper className="mr-2" />
            Notícias mais recentes
          </Button>
          <Button variant="outline" className="rounded-full">
            <Code className="mr-2" />
            Voz
          </Button>
        </div>
      </div>
    </div>
  );
}