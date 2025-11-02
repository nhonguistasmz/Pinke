import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ZanayaAvatar } from "./zanaya-avatar";

export function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div
      className={cn(
        "flex animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-300 items-end gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && <ZanayaAvatar className="h-8 w-8 self-start" />}
      <div
        className={cn(
          "max-w-xs rounded-lg px-4 py-3 text-sm shadow-md md:max-w-md lg:max-w-lg",
          isUser
            ? "rounded-br-none bg-primary text-primary-foreground"
            : "rounded-bl-none bg-card text-card-foreground"
        )}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}
