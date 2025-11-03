"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sidebar,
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
  SidebarMenu,
} from "@/components/ui/sidebar";
import { Home, PlusSquare, Download, Settings, Sparkles, UserCircle, Sun, Moon, MessageSquare, LogOut, Trash2, Mic, Volume2, VolumeX, ImageIcon, Shield } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking } from "@/firebase";
import { useConversations } from "@/lib/conversation-provider";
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
} from "@/components/ui/alert-dialog";
import { useAdmin } from "@/hooks/useAdmin";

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
      const messagesRef = collection(firestore, 'users', user.uid, 'conversations', conversationToDelete, 'messages');
      const messagesSnapshot = await getDocs(messagesRef);
      const batch = writeBatch(firestore);
      messagesSnapshot.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();

      const conversationRef = doc(firestore, 'users', user.uid, 'conversations', conversationToDelete);
      await deleteDoc(conversationRef);

      if (currentConversation?.id === conversationToDelete) {
        startNewConversation();
      }
    } catch (error) {
      console.error("Error deleting conversation: ", error);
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
              Esta ação não pode ser desfeita. Isso excluirá permanentemente sua conversa e removerá seus dados de nossos servidores.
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
  const { isAdmin } = useAdmin();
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
    return null;
  }

  if (user && !user.isAnonymous) {
    return (
      <>
        {isAdmin && (
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Admin" onClick={() => handleNavigation('/admin')}>
              <Shield />
              <span>Admin</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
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
  toggleTheme,
  theme,
}: {
  children: React.ReactNode;
  toggleTheme: () => void;
  theme: 'light' | 'dark' | null;
}) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const { user } = useUser();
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

  const handleImagineClick = () => {
    router.push('/imagine');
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
              <SidebarMenuButton tooltip="Conversa por Voz" onClick={handleVoiceClick}>
                <Mic />
                <span>Voz</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Imagine" onClick={handleImagineClick}>
                <ImageIcon />
                <span>Imagine</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <UserProfile />
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                onClick={() => {
                  toggleTheme();
                  if (isMobile) setOpenMobile(false);
                }}
              >
                {theme === 'dark' ? <Sun /> : <Moon />}
                <span>Alternar Tema</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>{children}</SidebarInset>
    </>
  );
}


export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light' | null>(null);
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userData } = useDoc<UserData>(userDocRef);

  useEffect(() => {
    const userTheme = userData?.theme;
    const initialTheme = userTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(initialTheme);
    document.documentElement.className = initialTheme;
  }, [userData?.theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => {
      const newTheme = prevTheme === 'dark' ? 'light' : 'dark';
      document.documentElement.className = newTheme;
      if (user && userDocRef) {
        setDocumentNonBlocking(userDocRef, { theme: newTheme }, { merge: true });
      }
      return newTheme;
    });
  };
  
  if (!theme) {
    return null; // or a loading spinner
  }

  return (
    <SidebarProvider>
      <MainLayout toggleTheme={toggleTheme} theme={theme}>
        {children}
      </MainLayout>
    </SidebarProvider>
  );
}
