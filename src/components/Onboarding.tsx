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
import { FileImage, FileText, Sparkles, Zap } from 'lucide-react';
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
      <AlertDialogContent className="max-w-md p-0 border-0 bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-blue-500/10 rounded-2xl">
        <AlertDialogHeader>
            <AlertDialogTitle className="sr-only">Introdução à Pinke AI</AlertDialogTitle>
        </AlertDialogHeader>
        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>
            {/* Slide 1: Welcome */}
            <CarouselItem>
              <div className="p-6">
                <Card className="bg-background/50 backdrop-blur-lg border-white/10 shadow-xl">
                  <CardContent className="flex flex-col items-center justify-center p-8 text-center aspect-square">
                    <div className="p-4 bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-blue-500/20 rounded-full mb-6 ring-2 ring-white/10">
                      <PinkeLogo className="w-20 h-20" />
                    </div>
                    <h3 className="text-2xl font-bold">Bem-vindo(a) à Pinke!</h3>
                    <p className="text-muted-foreground mt-2">
                      Sua assistente de IA para estudos, negócios e conversas casuais.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>

            {/* Slide 2: Features */}
            <CarouselItem>
                <div className="p-6">
                    <Card className="bg-background/50 backdrop-blur-lg border-white/10 shadow-xl">
                        <CardHeader className="pt-8">
                            <CardTitle className="text-center text-2xl font-bold">O que a Pinke pode fazer?</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col justify-center p-8 text-center gap-6">
                            <div className="space-y-6 text-left">
                                <div className="flex items-start gap-4">
                                    <div className="p-2 bg-primary/20 rounded-full text-primary">
                                        <FileText className="w-6 h-6 flex-shrink-0" />
                                    </div>
                                    <div>
                                        <h4 className='font-semibold text-lg'>Gerar Documentos</h4>
                                        <p className="text-sm text-muted-foreground">Crie relatórios, resumos e artigos completos em formato .pdf.</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="p-2 bg-primary/20 rounded-full text-primary">
                                        <FileImage className="w-6 h-6 flex-shrink-0" />
                                    </div>
                                    <div>
                                        <h4 className='font-semibold text-lg'>Criar Imagens</h4>
                                        <p className="text-sm text-muted-foreground">Transforme sua foto de perfil em personagens, avatares e muito mais.</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="p-2 bg-primary/20 rounded-full text-primary">
                                        <Sparkles className="w-6 h-6 flex-shrink-0" />
                                    </div>
                                    <div>
                                        <h4 className='font-semibold text-lg'>Modos de Chat</h4>
                                        <p className="text-sm text-muted-foreground">Alterne entre os modos <span className='font-bold text-primary/80'>Estudos</span>, <span className='font-bold text-primary/80'>Negócios</span> e <span className='font-bold text-primary/80'>Casual</span>.</p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </CarouselItem>
            
            {/* Slide 3: Premium Plan */}
            <CarouselItem>
                <div className="p-6">
                    <Card className="bg-background/50 backdrop-blur-lg border-primary/20 shadow-2xl">
                        <CardContent className="flex flex-col items-center justify-center p-8 text-center aspect-square">
                            <div className="p-4 bg-primary/20 rounded-full mb-4 ring-2 ring-primary/30">
                                <Zap className="w-10 h-10 text-primary" />
                            </div>
                            <h3 className="text-2xl font-bold">Desbloqueie o Potencial Máximo</h3>
                            <p className="text-muted-foreground mt-2 mb-6">
                            Com o plano Premium, você tem uploads de arquivos ilimitados e suporte prioritário.
                            </p>
                            <p className="text-4xl font-bold mb-6">50 MZN<span className="text-lg font-normal text-muted-foreground">/mês</span></p>
                            <Button onClick={handleUpgrade} className="w-full shadow-lg shadow-primary/20">
                                Pagar com WhatsApp
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </CarouselItem>

          </CarouselContent>
          <CarouselNext className="right-4 bg-background/50 border-white/20 hover:bg-background/80" />
          <CarouselPrevious className="left-4 bg-background/50 border-white/20 hover:bg-background/80" />
        </Carousel>
        <div className="flex justify-center items-center gap-4 p-4">
            <div className="flex items-center gap-2">
                {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={`h-2 rounded-full transition-all ${
                    current === i + 1 ? 'w-6 bg-primary' : 'w-2 bg-muted'
                    }`}
                />
                ))}
            </div>
            {current === 3 && (
                 <Button variant="ghost" onClick={handleClose}>Concluir</Button>
            )}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
