'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Mic, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { casualChatResponse } from '@/ai/flows/casual-chat-response';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import { useUser } from '@/firebase';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';


type Message = {
  role: 'user' | 'assistant';
  text: string;
};

type TranscriptSegment = {
    isFinal: boolean;
    text: string;
}

const SILENCE_TIMEOUT = 2000; // 2 seconds

export default function VoiceChatPage() {
  const [history, setHistory] = useState<Message[]>([]);
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [hasPermission, setHasPermission] = useState(false);

  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startRecognition = () => {
    if (recognitionRef.current && status !== 'listening') {
      console.log('Starting recognition');
      recognitionRef.current.start();
      setStatus('listening');
    }
  };

  const stopRecognition = () => {
    if (recognitionRef.current && status === 'listening') {
      console.log('Stopping recognition');
      recognitionRef.current.stop();
      setStatus('idle');
    }
  };
  
  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    setStatus('thinking');
    
    // Add user message to history
    const newUserMessage: Message = { role: 'user', text };
    setHistory(prev => [...prev, newUserMessage]);
    
    // Clear the transcript
    setTranscript([]);

    try {
        const aiHistory = history.map(h => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.text }));
        
        // Get AI text response
        const { response: aiText } = await casualChatResponse({
            message: text,
            history: aiHistory,
            userName: user?.displayName || undefined,
        });
        
        const newAssistantMessage: Message = { role: 'assistant', text: aiText };
        setHistory(prev => [...prev, newAssistantMessage]);
        
        // Get AI audio response
        const { audio: audioBase64 } = await textToSpeech({ text: aiText });
        
        // Play audio
        if (audioRef.current) {
            audioRef.current.src = audioBase64;
            audioRef.current.play();
            setStatus('speaking');
        }

    } catch (error) {
      console.error('Error in voice chat flow:', error);
      toast({
        variant: 'destructive',
        title: 'Ops! Algo deu errado.',
        description: 'Não foi possível processar a resposta.',
      });
      setStatus('listening'); // Go back to listening on error
    }
  };


  // Initialize SpeechRecognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({
        variant: 'destructive',
        title: 'Não suportado',
        description: 'O reconhecimento de voz não é suportado neste navegador.',
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'pt-BR';

    recognition.onstart = () => {
      console.log('Recognition started');
      setStatus('listening');
    };

    recognition.onresult = (event: any) => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      
      let newTranscript: TranscriptSegment[] = [];
      let finalTranscriptText = '';

      for (let i = 0; i < event.results.length; i++) {
        const segment = event.results[i];
        newTranscript.push({
            text: segment[0].transcript,
            isFinal: segment.isFinal,
        });
        if (segment.isFinal) {
            finalTranscriptText += segment[0].transcript + ' ';
        }
      }
      setTranscript(newTranscript.slice(event.resultIndex));

      if (finalTranscriptText.trim()) {
        recognition.stop();
        sendMessage(finalTranscriptText.trim());
      } else {
        silenceTimerRef.current = setTimeout(() => {
            const currentFinalTranscript = newTranscript
                .filter(t => t.isFinal)
                .map(t => t.text)
                .join(' ')
                .trim();
            
            if(currentFinalTranscript) {
                recognition.stop();
                sendMessage(currentFinalTranscript);
            }
        }, SILENCE_TIMEOUT);
      }
    };

    recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setHasPermission(false);
            toast({
                variant: 'destructive',
                title: 'Permissão negada',
                description: 'Você precisa permitir o acesso ao microfone para usar o chat de voz.',
            });
        }
        setStatus('idle');
    };

    recognition.onend = () => {
      console.log('Recognition ended');
      if (status === 'listening') {
        // Automatically restart if it wasn't stopped manually or for sending a message
         // startRecognition();
      }
      setStatus('idle');
    };

    recognitionRef.current = recognition;

    // Check for permission and start
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            setHasPermission(true);
            startRecognition();
        })
        .catch(() => {
            setHasPermission(false);
            toast({
                variant: 'destructive',
                title: 'Permissão necessária',
                description: 'Por favor, permita o acesso ao microfone para iniciar o chat de voz.',
            });
        });

    return () => {
      recognition.stop();
      if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Audio playback handling
  useEffect(() => {
    audioRef.current = new Audio();
    const audio = audioRef.current;

    const handleAudioEnd = () => {
      console.log('Audio finished playing');
      setStatus('listening');
      startRecognition();
    };
    audio.addEventListener('ended', handleAudioEnd);

    return () => {
      audio.removeEventListener('ended', handleAudioEnd);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderTranscript = () => {
    return transcript.map((segment, index) => (
      <span key={index} className={cn(segment.isFinal ? 'text-white' : 'text-gray-400')}>
        {segment.text}
      </span>
    ));
  };


  return (
    <div className="flex flex-col h-screen bg-background text-white p-4 relative">
      <header className="absolute top-4 left-4 z-10">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center text-center gap-8">
        <div className="relative">
            <Avatar
                className={cn('w-48 h-48 border-4', {
                    'border-blue-500': status === 'listening',
                    'border-purple-500': status === 'thinking',
                    'border-green-500': status === 'speaking',
                    'border-gray-600': status === 'idle',
                    'animate-pulse': status === 'listening' || status === 'speaking'
                })}
            >
                 <AvatarFallback className="bg-transparent">
                    <Sparkles className="w-24 h-24 text-primary" />
                 </AvatarFallback>
            </Avatar>
        </div>

        <div className="h-20 text-2xl font-medium">
            {status === 'thinking' && <p>Pensando...</p>}
            {status === 'listening' && transcript.length > 0 && (
                <p>{renderTranscript()}</p>
            )}
            {status === 'speaking' && <p>Pinke está falando...</p>}
            {!hasPermission && <p className='text-destructive text-lg'>Permissão do microfone necessária.</p>}
            {hasPermission && status === 'idle' && <p className='text-gray-400'>Toque no microfone para falar.</p>}
        </div>
      </div>
      
      <footer className="flex justify-center items-center p-4">
        <Button 
            size="icon" 
            className={cn("w-20 h-20 rounded-full", {
                'bg-blue-500 hover:bg-blue-600': status === 'listening',
                'bg-red-500 hover:bg-red-600': status !== 'listening',
            })}
            onClick={() => {
                if(status === 'listening') stopRecognition();
                else startRecognition();
            }}
            disabled={!hasPermission}
        >
            <Mic className="w-10 h-10" />
        </Button>
      </footer>
      <audio ref={audioRef} className="hidden" />
    </div>
  );
}
