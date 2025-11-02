import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function ZanayaAvatar({ className }: { className?: string }) {
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      <AvatarFallback className="bg-accent text-accent-foreground font-bold text-xl">
        Z
      </AvatarFallback>
    </Avatar>
  );
}
