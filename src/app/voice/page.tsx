'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Mic, Sparkles, Volume2, VolumeX } from 'lucide-react';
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
  const [transcript, setTranscript] = useState('');
  const [hasPermission, setHasPermission] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const finalTranscriptRef = useRef('');

  const startRecognition = () => {
    if (recognitionRef.current && status !== 'listening' && hasPermission) {
      try {
        finalTranscriptRef.current = '';
        setTranscript('');
        recognitionRef.current.start();
        setStatus('listening');
      } catch (e) {
        // This can happen if recognition is already started.
        console.warn("Could not start recognition", e);
      }
    }
  };

  const stopRecognition = () => {
    if (recognitionRef.current && status === 'listening') {
      recognitionRef.current.stop();
      // onend will set status to 'idle'
    }
  };
  
  const sendMessage = async (text: string) => {
    if (!text.trim()) {
        startRecognition(); // if there is no message, just start listening again
        return;
    }

    setStatus('thinking');
    
    const newUserMessage: Message = { role: 'user', text };
    const newHistory = [...history, newUserMessage];
    setHistory(newHistory);
    setTranscript('');
    finalTranscriptRef.current = '';


    try {
        const aiHistory = newHistory.map(h => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.text }));
        
        const { response: aiText } = await casualChatResponse({
            message: text,
            history: aiHistory,
            userName: user?.displayName || undefined,
        });
        
        const newAssistantMessage: Message = { role: 'assistant', text: aiText };
        setHistory(prev => [...prev, newAssistantMessage]);
        
        if (isMuted) {
            startRecognition();
            return;
        }

        const { audio: audioBase64 } = await textToSpeech({ text: aiText });
        
        if (audioRef.current) {
            setStatus('speaking');
            audioRef.current.src = audioBase64;
            audioRef.current.play();
        }

    } catch (error) {
      console.error('Error in voice chat flow:', error);
      toast({
        variant: 'destructive',
        title: 'Ops! Algo deu errado.',
        description: 'Não foi possível processar a resposta.',
      });
      startRecognition(); // Go back to listening on error
    }
  };


  // Initialize SpeechRecognition
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            setHasPermission(true);
            
            const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (!SpeechRecognition) {
              toast({
                variant: 'destructive',
                title: 'Não suportado',
                description: 'O reconhecimento de voz não é suportado neste navegador.',
              });
              setHasPermission(false);
              return;
            }

            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'pt-BR';

            recognition.onstart = () => {
              setStatus('listening');
            };

            recognition.onresult = (event: any) => {
              if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
              
              let interimTranscript = '';
              for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                  finalTranscriptRef.current += event.results[i][0].transcript + ' ';
                } else {
                  interimTranscript += event.results[i][0].transcript;
                }
              }
              setTranscript(finalTranscriptRef.current + interimTranscript);

              silenceTimerRef.current = setTimeout(() => {
                  stopRecognition();
                  sendMessage(finalTranscriptRef.current.trim());
              }, SILENCE_TIMEOUT);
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
              if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
              setStatus('idle');
            };

            recognitionRef.current = recognition;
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
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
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
      startRecognition();
    };
    audio.addEventListener('ended', handleAudioEnd);

    return () => {
      audio.removeEventListener('ended', handleAudioEnd);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (!isMuted && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        // if we were speaking, go back to listening
        if (status === 'speaking') {
            startRecognition();
        }
    }
    toast({
        title: isMuted ? 'Som ativado' : 'Som silenciado',
    });
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground p-4 relative">
      <header className="absolute top-4 left-4 right-4 z-10 flex justify-between">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <Button variant="ghost" size="icon" onClick={toggleMute}>
          {isMuted ? <VolumeX /> : <Volume2 />}
        </Button>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center text-center gap-8">
        <div className="relative">
            <Avatar
                className={cn('w-48 h-48 border-4', {
                    'border-blue-500 dark:border-blue-500': status === 'listening',
                    'border-purple-500 dark:border-purple-400': status === 'thinking',
                    'border-green-500 dark:border-green-400': status === 'speaking',
                    'border-gray-300 dark:border-gray-600': status === 'idle',
                    'animate-pulse': status === 'listening' || status === 'speaking'
                })}
            >
                 <AvatarFallback className="bg-transparent">
                    <Sparkles className="w-24 h-24 text-primary" />
                 </AvatarFallback>
            </Avatar>
        </div>

        <div className="h-20 text-2xl font-medium px-4">
            {status === 'thinking' && <p className="text-purple-500 dark:text-purple-400">Pensando...</p>}
            {status === 'listening' && (
                <p className="text-muted-foreground">{transcript || 'Ouvindo...'}</p>
            )}
            {status === 'speaking' && <p className="text-green-600 dark:text-green-400">Pinke está falando...</p>}
            {!hasPermission && <p className='text-destructive text-lg'>Permissão do microfone necessária.</p>}
            {hasPermission && status === 'idle' && (
              <p className='text-muted-foreground'>
                {finalTranscriptRef.current ? 'Toque para continuar' : 'Toque no microfone para falar.'}
              </p>
            )}
        </div>
      </div>
      
      <footer className="flex justify-center items-center p-4">
        <Button 
            size="icon" 
            className={cn("w-20 h-20 rounded-full transition-colors text-white", {
                'bg-blue-500 hover:bg-blue-600': status === 'listening',
                'bg-red-500 hover:bg-red-600': status !== 'listening' && status !== 'idle',
                'bg-primary hover:bg-primary/90': status === 'idle',
            })}
            onClick={() => {
                if(status === 'listening') {
                    stopRecognition();
                    sendMessage(finalTranscriptRef.current.trim());
                } else if (status === 'idle') {
                    startRecognition();
                }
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
