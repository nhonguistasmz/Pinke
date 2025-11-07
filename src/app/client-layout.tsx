'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Home,
  PlusSquare,
  Settings,
  Sparkles,
  UserCircle,
  Sun,
  Moon,
  MessageSquare,
  LogOut,
  Trash2,
  Mic,
  ImageIcon,
  Shield,
  MessageCircle as MessageCircleIcon,
  User,
  LogIn,
  PanelLeft,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { useConversations } from '@/lib/conversation-provider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUser, useFirestore } from '@/firebase/provider';
import { Button } from '@/components/ui/button';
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
} from '@/components/ui/alert-dialog';
import { useAdmin } from '@/hooks/useAdmin';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';


function ConversationsList() {
  const { conversations, setCurrentConversation, currentConversation, startNewConversation } = useConversations();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);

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
      console.error('Error deleting conversation: ', error);
    } finally {
      setIsDeleting(false);
      setConversationToDelete(null);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
        onClick={startNewConversation}
      >
        <PlusSquare className="w-5 h-5" />
        Novo Chat
      </Button>
      <ScrollArea className="flex-1">
        <nav className="flex-1 p-0 flex flex-col gap-2">
          {conversations.map(conv => (
            <Button
              key={conv.id}
              variant={currentConversation?.id === conv.id ? 'secondary' : 'ghost'}
              className="w-full justify-between items-center group gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
              onClick={() => setCurrentConversation(conv)}
            >
              <div className="flex items-center gap-3 truncate">
                <MessageSquare className="w-5 h-5" />
                <span className="truncate">
                  {conv.title || `Chat - ${new Date(conv.startTime.toDate()).toLocaleTimeString()}`}
                </span>
              </div>
              <Trash2
                className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={e => {
                  e.stopPropagation();
                  setConversationToDelete(conv.id);
                }}
              />
            </Button>
          ))}
        </nav>
      </ScrollArea>
      <AlertDialog open={!!conversationToDelete} onOpenChange={open => !open && setConversationToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente sua conversa e removerá seus dados de nossos servidores.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConversationToDelete(null)} disabled={isDeleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConversation} disabled={isDeleting}>
              {isDeleting ? 'Excluindo...' : 'Continuar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface UserData {
  name: string;
  photoURL?: string;
  theme?: 'light' | 'dark';
}

function MainLayout({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light' | null>(null);
  
  const { user } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userData } = useDoc<UserData>(userDocRef);

  useEffect(() => {
    const initialTheme = userData?.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(initialTheme);
    document.documentElement.className = initialTheme;
  }, [userData?.theme]);
  
  const [titleGlowColor, setTitleGlowColor] = useState('hsl(280, 100%, 60%)');

  useEffect(() => {
    const glowInterval = setInterval(() => {
      const hue = Math.floor(Math.random() * 360);
      setTitleGlowColor(`hsl(${hue}, 100%, 60%)`);
    }, 2000);
    return () => clearInterval(glowInterval);
  }, []);

  if (!theme) {
    return null; // or a loading spinner
  }

  const toggleTheme = () => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === 'dark' ? 'light' : 'dark';
      document.documentElement.className = newTheme;
      if (user && userDocRef) {
        setDocumentNonBlocking(userDocRef, { theme: newTheme }, { merge: true });
      }
      return newTheme;
    });
  };

  const handleLogout = () => {
    auth.signOut();
    router.push('/');
  };

  const SidebarContent = () => (
    <>
      <div className="p-5 border-b border-border/30">
        <motion.h2
          className="text-xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
        >
          Conversas
        </motion.h2>
      </div>
      <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
        <ConversationsList />
      </nav>
      <div className="p-4 border-t border-border/30 text-center text-sm text-muted-foreground flex flex-col gap-2">
        {user && user.isAnonymous && (
            <>
              <Button
                variant="default"
                className="w-full justify-start gap-3 rounded-xl shadow-sm"
                onClick={() => router.push('/signup')}
              >
                <UserCircle className="w-5 h-5" /> Criar Conta
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
                onClick={() => router.push('/login')}
              >
                <LogIn className="w-5 h-5" /> Entrar
              </Button>
            </>
          )}
        {user && !user.isAnonymous && (
          <>
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
              onClick={() => router.push('/profile')}
            >
              <User className="w-5 h-5" /> Perfil
            </Button>
            {isAdmin && (
               <Button
                variant="ghost"
                className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
                onClick={() => router.push('/admin')}
              >
                <Shield className="w-5 h-5" /> Admin
              </Button>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5" /> Sair
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          onClick={toggleTheme}
          className="w-full justify-start gap-3 rounded-xl hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary shadow-sm"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          Alternar Tema
        </Button>
        <span>Pinke v1.0</span>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-gradient-to-b from-background via-background/90 to-background/60 relative overflow-hidden">
      {isMobile ? (
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
             {/* This button is now part of the main content area */}
             <div />
          </SheetTrigger>
          <SheetContent side="left" className="w-[85%] max-w-xs p-0 border-r-0 bg-background/80 backdrop-blur-lg flex flex-col overflow-y-auto">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      ) : (
        <motion.aside
          className="w-72 border-r border-border/30 flex flex-col backdrop-blur-md bg-background/40 shadow-lg overflow-y-auto"
          initial={{ x: -300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <SidebarContent />
        </motion.aside>
      )}
      <main className="flex flex-col flex-1 h-screen overflow-hidden">
        {children}
        {isMobile && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="fixed top-4 left-4 z-20 bg-background/50 backdrop-blur-md rounded-full"
            onClick={() => setMobileMenuOpen(true)}
          >
            <PanelLeft />
          </Button>
        )}
      </main>
    </div>
  );
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
      <MainLayout>
        {children}
      </MainLayout>
  );
}
