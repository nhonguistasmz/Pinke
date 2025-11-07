
'use client';

import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from './ui/button';
import { BookOpen, Briefcase, FileImage, FileText, Sparkles, Zap, Handshake } from 'lucide-react';
import PinkeLogo from './PinkeLogo';

const ONBOARDING_VERSION = 'v2';
const ONBOARDING_KEY = `onboarding_${ONBOARDING_VERSION}_completed`;

export function Onboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem(ONBOARDING_KEY);
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  useEffect(() => {
    if (!api) {
      return;
    }
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);

    api.on('select', () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);

  const handleClose = () => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setShowOnboarding(false);
  };

  const handleUpgrade = () => {
    const message = encodeURIComponent(
      'Olá, gostaria de fazer o upgrade do meu plano na Pinke AI.'
    );
    window.open(`https://wa.me/258841744906?text=${message}`, '_blank');
    handleClose();
  };

  if (!showOnboarding) {
    return null;
  }

  return (
    <AlertDialog open={showOnboarding} onOpenChange={setShowOnboarding}>
      <AlertDialogContent className="max-w-md p-0 border-0">
        <AlertDialogHeader>
            <AlertDialogTitle className="sr-only">Introdução à Pinke AI</AlertDialogTitle>
        </AlertDialogHeader>
        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>
            {/* Slide 1: Welcome */}
            <CarouselItem>
              <Card className="bg-transparent border-0">
                <CardContent className="flex flex-col items-center justify-center p-6 text-center aspect-square">
                  <div className="p-4 bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 rounded-full mb-6">
                    <PinkeLogo className="w-20 h-20" />
                  </div>
                  <h3 className="text-2xl font-bold">Bem-vindo(a) à Pinke!</h3>
                  <p className="text-muted-foreground mt-2">
                    Sua assistente de IA para estudos, negócios e conversas casuais.
                  </p>
                </CardContent>
              </Card>
            </CarouselItem>

            {/* Slide 2: Features */}
            <CarouselItem>
                <Card className="bg-transparent border-0">
                    <CardHeader>
                        <CardTitle className="text-center">O que a Pinke pode fazer?</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center p-6 pt-0 text-center gap-4">
                        <div className="space-y-4 text-left">
                            <div className="flex items-start gap-4">
                                <FileText className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                                <div>
                                    <h4 className='font-semibold'>Gerar Documentos</h4>
                                    <p className="text-sm text-muted-foreground">Crie relatórios, resumos e artigos completos em formato .docx e .pdf.</p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <FileImage className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                                <div>
                                    <h4 className='font-semibold'>Criar Imagens</h4>
                                    <p className="text-sm text-muted-foreground">Transforme sua foto de perfil em personagens, avatares e muito mais.</p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <Sparkles className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                                <div>
                                    <h4 className='font-semibold'>Modos de Chat</h4>
                                    <p className="text-sm text-muted-foreground">Alterne entre os modos <span className='font-bold'>Estudos</span>, <span className='font-bold'>Negócios</span> e <span className='font-bold'>Casual</span> para respostas personalizadas.</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </CarouselItem>
            
            {/* Slide 3: Premium Plan */}
            <CarouselItem>
                <Card className="bg-transparent border-0">
                    <CardContent className="flex flex-col items-center justify-center p-6 text-center aspect-square">
                        <div className="p-4 bg-primary/20 rounded-full mb-4">
                            <Zap className="w-10 h-10 text-primary" />
                        </div>
                        <h3 className="text-2xl font-bold">Desbloqueie o Potencial Máximo</h3>
                        <p className="text-muted-foreground mt-2 mb-4">
                        Com o plano Premium, você tem uploads de arquivos ilimitados e suporte prioritário.
                        </p>
                         <p className="text-4xl font-bold mb-6">50 MZN<span className="text-lg font-normal text-muted-foreground">/mês</span></p>
                        <Button onClick={handleUpgrade} className="w-full">
                            Pagar com WhatsApp
                        </Button>
                    </CardContent>
                </Card>
            </CarouselItem>

          </CarouselContent>
          {current !== 3 && <CarouselNext className="right-2" />}
          {current !== 1 && <CarouselPrevious className="left-2" />}
        </Carousel>
        <div className="flex justify-center p-4">
            {current === 3 ? (
                 <Button variant="outline" onClick={handleClose}>Concluir</Button>
            ) : (
                <div className="flex items-center gap-2">
                    {Array.from({ length: count }).map((_, i) => (
                    <div
                        key={i}
                        className={`h-2 w-2 rounded-full transition-all ${
                        current === i + 1 ? 'w-4 bg-primary' : 'bg-muted'
                        }`}
                    />
                    ))}
                </div>
            )}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
