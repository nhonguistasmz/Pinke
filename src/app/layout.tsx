"use client";

import type { Metadata } from "next";
import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Home, PlusSquare, Download, Settings, Sparkles, UserCircle, Sun, Moon, MessageSquare, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FirebaseClientProvider, useAuth } from "@/firebase";
import { ConversationProvider, useConversations } from "@/lib/conversation-provider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useUser } from "@/firebase/provider";
import { Button } from "@/components/ui/button";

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
                  {conv.title || `Chat - ${new Date(conv.startTime.toDate()).toLocaleTimeString()}`}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </ScrollArea>
    </>
  );
}

function UserProfile() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    auth.signOut();
    router.push('/');
  };

  const handleLogin = () => {
    router.push('/login');
  };

  if (isUserLoading) {
    return null; // Or a loading spinner
  }

  if (user && !user.isAnonymous) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Sign Out" onClick={handleLogout}>
          <LogOut />
          <span>Sign Out</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip="Profile" onClick={handleLogin}>
        <UserCircle />
        <span>Profile</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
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
                  <ConversationsList />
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
                    <UserProfile />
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
