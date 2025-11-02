"use client";

import { useState, useEffect } from "react";
import { Timestamp } from "firebase/firestore";

interface Conversation {
  id: string;
  userId: string;
  startTime: Timestamp;
}

export const useCurrentConversation = () => {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);

  useEffect(() => {
    // This could be extended to load the last conversation from localStorage
  }, []);

  return { currentConversation, setCurrentConversation };
};
