'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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

const SILENCE_TIMEOUT = 2000; // 2 seconds

export default function VoiceChatPage() {
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState('');
  const [hasPermission, setHasPermission] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();

  const historyRef = useRef<Message[]>([]);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const finalTranscriptRef = useRef('');
  const isMountedRef = useRef(true);
  
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || !isMountedRef.current) return;

    if (isMountedRef.current) setStatus('thinking');
    
    const newUserMessage: Message = { role: 'user', text };
    historyRef.current = [...historyRef.current, newUserMessage];
    
    finalTranscriptRef.current = '';
    setTranscript('');

    try {
        const aiHistory = historyRef.current.map(h => ({ role: h.role, content: h.text }));
        
        const { response: aiText } = await casualChatResponse({
            message: text,
            history: aiHistory,
            userName: user?.displayName || undefined,
        });

        if (!isMountedRef.current) return;

        const newAssistantMessage: Message = { role: 'assistant', text: aiText };
        historyRef.current = [...historyRef.current, newAssistantMessage];

        if (isMuted) {
          setStatus('idle');
          // eslint-disable-next-line @typescript-eslint/no-use-before-define
          startRecognition();
          return;
        }

        const { audio: audioBase64 } = await textToSpeech({ text: aiText });
        
        if (!isMountedRef.current) return;
        
        if (audioRef.current && audioBase64) {
            // eslint-disable-next-line @typescript-eslint/no-use-before-define
            stopRecognition();
            setStatus('speaking');
            audioRef.current.src = audioBase64;
            audioRef.current.play();
        } else {
            setStatus('idle');
            // eslint-disable-next-line @typescript-eslint/no-use-before-define
            startRecognition();
        }

    } catch (error) {
      console.error('Error in voice chat flow:', error);
      toast({
        variant: 'destructive',
        title: 'Ops! Algo deu errado.',
        description: 'Não foi possível processar a resposta.',
      });
      if (isMountedRef.current) {
        setStatus('idle');
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        startRecognition();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted, toast, user]);

  const handleSendFinalMessage = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    stopRecognition();
    const messageToSend = finalTranscriptRef.current.trim();
    if (messageToSend) {
      sendMessage(messageToSend);
    } else {
        if(isMountedRef.current) {
            setStatus('idle');
            // eslint-disable-next-line @typescript-eslint/no-use-before-define
            startRecognition();
        }
    }
  }, [sendMessage]);

  const startRecognition = useCallback(() => {
    if (recognitionRef.current && status !== 'listening' && hasPermission) {
      try {
        finalTranscriptRef.current = '';
        setTranscript('');
        recognitionRef.current.start();
      } catch (e) {
        // console.warn("Could not start recognition, it might already be active.", e);
        if (isMountedRef.current) setStatus('idle');
      }
    }
  }, [hasPermission, status]);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current && (status === 'listening' || (recognitionRef.current as any).recognizing)) {
      recognitionRef.current.stop();
    }
  }, [status]);


  useEffect(() => {
    isMountedRef.current = true;
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            if (!isMountedRef.current) return;
            setHasPermission(true);
            
            const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (!SpeechRecognition) {
              toast({
                variant: 'destructive',
                title: 'Não suportado',
                description: 'O reconhecimento de voz não é suportado neste navegador.',
              });
              if (isMountedRef.current) setHasPermission(false);
              return;
            }

            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'pt-BR';

            recognition.onstart = () => {
              if (isMountedRef.current) setStatus('listening');
            };

            recognition.onresult = (event: SpeechRecognitionEvent) => {
              if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
              if (status !== 'listening' || !isMountedRef.current) return;

              let interimTranscript = '';
              let localFinalTranscript = '';
              for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                  localFinalTranscript += event.results[i][0].transcript.trim() + ' ';
                } else {
                  interimTranscript += event.results[i][0].transcript;
                }
              }
              
              if (localFinalTranscript){
                finalTranscriptRef.current += localFinalTranscript;
              }
              setTranscript(finalTranscriptRef.current + interimTranscript);
              silenceTimerRef.current = setTimeout(handleSendFinalMessage, SILENCE_TIMEOUT);
              
            };

            recognition.onerror = (event: any) => {
                if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                    if (isMountedRef.current) setHasPermission(false);
                    toast({
                        variant: 'destructive',
                        title: 'Permissão negada',
                        description: 'Você precisa permitir o acesso ao microfone para usar o chat de voz.',
                    });
                } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
                    toast({
                        variant: 'destructive',
                        title: 'Erro de Reconhecimento',
                        description: `Ocorreu um erro: ${event.error}`,
                    });
                }
                 if (isMountedRef.current) setStatus('idle');
            };

            recognition.onend = () => {
              if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
              if (isMountedRef.current && status === 'listening') {
                setStatus('idle');
              }
            };

            recognitionRef.current = recognition;
            startRecognition();

        })
        .catch(() => {
            if (!isMountedRef.current) return;
            setHasPermission(false);
            toast({
                variant: 'destructive',
                title: 'Permissão necessária',
                description: 'Por favor, permita o acesso ao microfone para iniciar o chat de voz.',
            });
        });

    return () => {
      isMountedRef.current = false;
      if (recognitionRef.current) {
        recognitionRef.current.abort(); // Use abort for immediate stop
        recognitionRef.current = null;
      }
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current = new Audio();
    const audio = audioRef.current;

    const handleAudioEnd = () => {
      if(isMountedRef.current) {
        finalTranscriptRef.current = '';
        setTranscript('');
        setStatus('idle');
        startRecognition();
      }
    };
    audio.addEventListener('ended', handleAudioEnd);

    return () => {
      audio.removeEventListener('ended', handleAudioEnd);
    };
  }, [startRecognition]);

  const toggleMute = () => {
    setIsMuted(prev => {
      const isNowMuted = !prev;
      if (isNowMuted && audioRef.current && status === 'speaking') {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
          // Manually trigger what 'ended' would do
          finalTranscriptRef.current = '';
          setTranscript('');
          setStatus('idle');
          startRecognition();
      }
      toast({ title: isNowMuted ? 'Som silenciado' : 'Som ativado' });
      return isNowMuted;
    });
  };

  return (
    <div className="flex flex-col h-screen bg-background p-4 relative text-foreground">
      <header className="absolute top-4 left-4 right-4 z-10 flex justify-between">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="text-foreground/80" />
        </Button>
        <Button variant="ghost" size="icon" onClick={toggleMute}>
          {isMuted ? <VolumeX className="text-foreground/80" /> : <Volume2 className="text-foreground/80" />}
        </Button>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center text-center gap-8">
        <div className="relative">
            <Avatar
                className={cn('w-48 h-48 border-4', {
                    'border-blue-500 dark:border-blue-400': status === 'listening',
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
            {status === 'speaking' && <p className="text-green-500 dark:text-green-400">Pinke está falando...</p>}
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
            className={cn("w-20 h-20 rounded-full transition-colors", {
                'bg-blue-500 hover:bg-blue-600 text-white dark:bg-blue-500 dark:hover:bg-blue-600': status === 'listening',
                'bg-red-500 hover:bg-red-600 text-white dark:bg-red-500 dark:hover:bg-red-600': status === 'thinking' || status === 'speaking',
                'bg-primary hover:bg-primary/90 text-primary-foreground': status === 'idle',
            })}
            onClick={() => {
                if(status === 'listening') {
                   handleSendFinalMessage();
                } else if (status === 'idle') {
                    startRecognition();
                }
            }}
            disabled={!hasPermission || status === 'thinking' || status === 'speaking'}
        >
            <Mic className="w-10 h-10" />
        </Button>
      </footer>
      <audio ref={audioRef} className="hidden" />
    </div>
  );
}
