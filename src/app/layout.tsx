"use client";

import type { Metadata } from "next";
import { useState, useEffect } from "react";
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
  SidebarMenuAction,
  useSidebar,
} from "@/components/ui/sidebar";
import { Home, PlusSquare, Download, Settings, Sparkles, UserCircle, Sun, Moon, MessageSquare, LogOut, Trash2, Mic, Volume2, VolumeX } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FirebaseClientProvider, useAuth, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase";
import { ConversationProvider, useConversations } from "@/lib/conversation-provider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useUser, useFirestore } from "@/firebase/provider";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { doc, collection, getDocs, writeBatch, deleteDoc } from 'firebase/firestore';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"


// Metadata is not supported in client components, so we comment it out.
// export const metadata: Metadata = {
//   title: 'Pinke AI',
//   description: 'A friendly and casual AI assistant.',
// };

function ConversationsList() {
  const { conversations, setCurrentConversation, currentConversation, startNewConversation } = useConversations();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);
  const { isMobile, setOpenMobile } = useSidebar();

  const handleStartNewConversation = () => {
    startNewConversation();
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleSelectConversation = (conv: any) => {
    setCurrentConversation(conv);
    if (isMobile) {
      setOpenMobile(false);
    }
  };


  const handleDeleteConversation = async () => {
    if (!conversationToDelete || !user) return;

    setIsDeleting(true);
    try {
      // 1. Delete all messages in the conversation's subcollection
      const messagesRef = collection(firestore, 'users', user.uid, 'conversations', conversationToDelete, 'messages');
      const messagesSnapshot = await getDocs(messagesRef);
      const batch = writeBatch(firestore);
      messagesSnapshot.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();

      // 2. Delete the conversation document itself
      const conversationRef = doc(firestore, 'users', user.uid, 'conversations', conversationToDelete);
      await deleteDoc(conversationRef);


      // 3. Reset UI if the current conversation was deleted
      if (currentConversation?.id === conversationToDelete) {
        startNewConversation();
      }
    } catch (error) {
      console.error("Error deleting conversation: ", error);
      // Optionally show a toast notification for the error
    } finally {
      setIsDeleting(false);
      setConversationToDelete(null);
    }
  };


  if (user?.isAnonymous) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Novo Chat" onClick={handleStartNewConversation}>
          <PlusSquare />
          <span>Novo Chat</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip="Novo Chat" onClick={handleStartNewConversation}>
          <PlusSquare />
          <span>Novo Chat</span>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarSeparator />
      <ScrollArea className="flex-1">
        <SidebarMenu>
          {conversations.map((conv) => (
            <SidebarMenuItem key={conv.id}>
              <SidebarMenuButton
                tooltip="Ver Chat"
                isActive={currentConversation?.id === conv.id}
                onClick={() => handleSelectConversation(conv)}
              >
                <MessageSquare />
                <span className="truncate">
                  {conv.title || `Chat - ${new Date(conv.startTime.toDate()).toLocaleTimeString()}`}
                </span>
              </SidebarMenuButton>
              <SidebarMenuAction
                showOnHover
                tooltip={{ children: "Apagar conversa" }}
                onClick={(e) => {
                  e.stopPropagation();
                  setConversationToDelete(conv.id);
                }}
              >
                <Trash2 />
              </SidebarMenuAction>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </ScrollArea>
       <AlertDialog open={!!conversationToDelete} onOpenChange={(open) => !open && setConversationToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente sua
              conversa e removerá seus dados de nossos servidores.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConversationToDelete(null)} disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConversation} disabled={isDeleting}>
              {isDeleting ? 'Excluindo...' : 'Continuar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function UserProfile() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleNavigation = (path: string) => {
    router.push(path);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleLogout = () => {
    auth.signOut();
    handleNavigation('/');
  };

  const handleLogin = () => {
    handleNavigation('/login');
  };

  if (isUserLoading) {
    return null; // Or a loading spinner
  }

  if (user && !user.isAnonymous) {
    return (
      <>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Perfil" onClick={() => handleNavigation('/profile')}>
            <UserCircle />
            <span>Perfil</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip="Sair" onClick={handleLogout}>
            <LogOut />
            <span>Sair</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton tooltip="Perfil" onClick={handleLogin}>
        <UserCircle />
        <span>Entrar / Cadastrar</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

interface UserData {
  name: string;
  photoURL?: string;
  theme?: 'light' | 'dark';
}

function UserAvatar() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userData } = useDoc<UserData>(userDocRef);

  if (isUserLoading) {
    return (
      <Avatar>
        <AvatarFallback>
          <Sparkles />
        </AvatarFallback>
      </Avatar>
    );
  }
  
  return (
    <Avatar>
      {userData?.photoURL && <AvatarImage src={userData.photoURL} alt={userData.name} />}
      <AvatarFallback>
        {userData?.name ? userData.name.charAt(0).toUpperCase() : <Sparkles />}
      </AvatarFallback>
    </Avatar>
  );
}


function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userData } = useDoc<UserData>(userDocRef);
  
  const handleLogoClick = () => {
    router.push('/');
    if (isMobile) {
        setOpenMobile(false);
    }
  };
  
    const handleVoiceClick = () => {
    router.push('/voice');
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <>
        <Sidebar>
          <SidebarHeader>
            <Link href="/" onClick={handleLogoClick} className="p-2 flex items-center gap-2 text-foreground hover:no-underline">
                <UserAvatar />
                <div className="flex flex-col">
                  <span className="text-lg font-semibold tracking-tight">
                    {userData?.name || 'Pinke'}
                  </span>
                </div>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <ConversationsList />
          </SidebarContent>
          <SidebarFooter className="flex-col !items-stretch">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                    tooltip="Conversa por Voz"
                    onClick={handleVoiceClick}
                >
                    <Mic />
                    <span>Voz</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <UserProfile />
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>{children}</SidebarInset>
      <Toaster />
    </>
  );
}


function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // NOTE: This is not a real user object, just a placeholder.
  // The actual user object is fetched from Firebase in the MainLayout component.
  // We need to pass a placeholder here because the useUser hook is not available yet.
  const user = { uid: '', isAnonymous: true }; 
  const firestore = null;
  const userDocRef = null;

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    if (userDocRef) {
      setDocumentNonBlocking(userDocRef, { theme: newTheme }, { merge: true });
    }
  };

  return (
    <html lang="pt" className={theme} suppressHydrationWarning>
       <head>
        <title>Pinke AI</title>
        <meta name="description" content="Uma assistente de IA amigável e casual." />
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
              <MainLayout>
                {children}
              </MainLayout>
              <div className="fixed bottom-4 right-4 z-50">
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={toggleTheme}
                    className="rounded-full"
                  >
                    {theme === "dark" ? <Sun /> : <Moon />}
                  </Button>
              </div>
            </SidebarProvider>
          </ConversationProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}


export default RootLayout;
