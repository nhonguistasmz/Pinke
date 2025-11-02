"use client";

import type { Metadata } from "next";
import { useState } from "react";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import {
  Sidebar,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
  SidebarContent,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Home, PlusSquare, Download, Settings, Sparkles, UserCircle, Sun, Moon, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FirebaseClientProvider } from "@/firebase";
import { ConversationProvider, useConversations } from "@/lib/conversation-provider";
import { ScrollArea } from "@/components/ui/scroll-area";

// Metadata is not supported in client components, so we comment it out.
// export const metadata: Metadata = {
//   title: 'Pinke AI',
//   description: 'A friendly and casual AI assistant.',
// };

function ConversationsList() {
  const { conversations, setCurrentConversation, currentConversation, startNewConversation } = useConversations();

  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="New Chat" onClick={startNewConversation}>
          <PlusSquare />
          <span>New Chat</span>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarSeparator />
      <ScrollArea className="flex-1">
        <SidebarMenu>
          {conversations.map((conv) => (
            <SidebarMenuItem key={conv.id}>
              <SidebarMenuButton
                tooltip="View Chat"
                isActive={currentConversation?.id === conv.id}
                onClick={() => setCurrentConversation(conv)}
              >
                <MessageSquare />
                <span className="truncate">
                  {conv.firstMessage || `Chat - ${new Date(conv.startTime.toDate()).toLocaleTimeString()}`}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </ScrollArea>
    </>
  );
}


function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "dark" ? "light" : "dark"));
  };

  const handleExport = () => {
    // This functionality will be fully implemented in page.tsx as it needs access to messages
    alert("Export functionality will be available from the active chat window.");
  };

  return (
    <html lang="en" className={theme} suppressHydrationWarning>
      <head>
        <title>Pinke AI</title>
        <meta name="description" content="A friendly and casual AI assistant." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <ConversationProvider>
            <SidebarProvider>
              <Sidebar>
                <SidebarHeader>
                  <div className="p-2 flex items-center gap-2">
                    <Avatar>
                      <AvatarFallback>
                        <Sparkles />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-lg font-semibold tracking-tight">
                        Pinke
                      </span>
                    </div>
                  </div>
                </SidebarHeader>
                <SidebarContent>
                  <SidebarMenu>
                    <ConversationsList />
                  </SidebarMenu>
                </SidebarContent>
                <SidebarFooter className="flex-col !items-stretch">
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        tooltip="Toggle Theme"
                        onClick={toggleTheme}
                      >
                        {theme === "dark" ? <Sun /> : <Moon />}
                        <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton tooltip="Profile">
                        <UserCircle />
                        <span>Profile</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarFooter>
              </Sidebar>
              <SidebarInset>{children}</SidebarInset>
            </SidebarProvider>
          </ConversationProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}

// Since we are using client component, we need to export it as default
export default RootLayout;
