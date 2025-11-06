import { Timestamp } from "firebase/firestore";

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Timestamp;
  imageUrl?: string;
  fileName?: string;
  isDocument?: boolean;
}

    