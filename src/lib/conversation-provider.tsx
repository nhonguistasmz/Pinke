"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Timestamp, collection, query, orderBy } from "firebase/firestore";
import { useCollection, useMemoFirebase } from "@/firebase";
import { useUser, useFirestore } from "@/firebase/provider";

interface Conversation {
  id: string;
  userId: string;
  startTime: Timestamp;
  firstMessage?: string; // Optional: to display a preview
}

interface ConversationContextType {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  setCurrentConversation: (conversation: Conversation) => void;
  startNewConversation: () => void;
  isLoading: boolean;
}

const ConversationContext = createContext<ConversationContextType | undefined>(undefined);

export const ConversationProvider = ({ children }: { children: ReactNode }) => {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const { user } = useUser();
  const firestore = useFirestore();

  const conversationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `users/${user.uid}/conversations`),
      orderBy("startTime", "desc")
    );
  }, [user, firestore]);

  const { data: conversations, isLoading } = useCollection<Conversation>(conversationsQuery);

  const startNewConversation = () => {
    setCurrentConversation(null);
  };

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
