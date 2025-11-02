"use client";

import { useState, useEffect } from "react";

interface Conversation {
  id: string;
}

export const useCurrentConversation = () => {
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);

  useEffect(() => {
    // This could be extended to load the last conversation from localStorage
  }, []);

  return { currentConversation, setCurrentConversation };
};
