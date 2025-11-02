
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Timestamp, collection, query, orderBy } from "firebase/firestore";
import { useCollection, useMemoFirebase } from "@/firebase";
import { useUser, useFirestore } from "@/firebase/provider";

type ConversationMode = 'casual' | 'estudos' | 'negocios';

interface Conversation {
  id: string;
  userId: string;
  startTime: Timestamp;
  title?: string;
  mode?: ConversationMode;
}

interface ConversationContextType {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  setCurrentConversation: (conversation: Conversation | null) => void;
  startNewConversation: () => void;
  isLoading: boolean;
}

const ConversationContext = createContext<ConversationContextType | undefined>(undefined);

export const ConversationProvider = ({ children }: { children: ReactNode }) => {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const conversationsQuery = useMemoFirebase(() => {
    if (!user || user.isAnonymous) return null;
    return query(
      collection(firestore, `users/${user.uid}/conversations`),
      orderBy("startTime", "desc")
    );
  }, [user, firestore]);

  const { data: conversations, isLoading } = useCollection<Conversation>(conversationsQuery);

  const startNewConversation = () => {
    setCurrentConversation(null);
    router.push('/');
  };
  
  // If the user logs out or becomes anonymous, clear the conversations
  useEffect(() => {
    if (!user || user.isAnonymous) {
      setCurrentConversation(null);
    }
  }, [user]);

  const contextValue = {
    conversations: conversations || [],
    currentConversation,
    setCurrentConversation,
    startNewConversation,
    isLoading,
  };

  return (
    <ConversationContext.Provider value={contextValue}>
      {children}
    </ConversationContext.Provider>
  );
};

export const useConversations = () => {
  const context = useContext(ConversationContext);
  if (context === undefined) {
    throw new Error("useConversations must be used within a ConversationProvider");
  }
  return context;
};
