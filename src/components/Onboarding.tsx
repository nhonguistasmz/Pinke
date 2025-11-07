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
import { motion } from 'framer-motion';

const ONBOARDING_VERSION = 'v2';
const ONBOARDING_KEY = `onboarding_${ONBOARDING_VERSION}_completed`;

export function Onboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);
  const [titleGlowColor, setTitleGlowColor] = useState("hsl(280, 100%, 60%)");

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

  useEffect(() => {
    const glowInterval = setInterval(() => {
      const hue = Math.floor(Math.random() * 360);
      setTitleGlowColor(`hsl(${hue}, 100%, 60%)`);
    }, 2000);
    return () => clearInterval(glowInterval);
  }, []);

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
      <AlertDialogContent className="w-[90vw] max-w-md h-auto max-h-[90vh] overflow-y-auto p-0 border-0 bg-gradient-to-br from-background/80 via-background/60 to-background/40 backdrop-blur-md shadow-xl rounded-2xl sm:max-w-lg sm:p-2">
        <AlertDialogHeader>
          <AlertDialogTitle className="sr-only">Introdução à Pinke AI</AlertDialogTitle>
        </AlertDialogHeader>
        <Carousel setApi={setApi} className="w-full h-auto">
          <CarouselContent className="h-auto">
            {/* Slide 1: Welcome */}
            <CarouselItem className="h-auto">
              <motion.div
                className="h-auto"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="bg-transparent border-0 h-auto">
                  <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center h-auto">
                    <motion.div
                      className="p-3 sm:p-4 bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-blue-500/30 rounded-full mb-4 sm:mb-6 shadow-lg"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    >
                      <PinkeLogo className="w-16 h-16 sm:w-20 sm:h-20" />
                    </motion.div>
                    <motion.h3
                      className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                      animate={{
                        textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 25px ${titleGlowColor}`],
                      }}
                      transition={{ duration: 1.2, repeat: Infinity, repeatType: "mirror" }}
                    >
                      Bem-vindo(a) à Pinke!
                    </motion.h3>
                    <p className="text-sm sm:text-base text-muted-foreground mt-2">
                      Sua assistente de IA para estudos, negócios e conversas casuais.
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </CarouselItem>

            {/* Slide 2: Features */}
            <CarouselItem className="h-auto">
              <motion.div
                className="h-auto"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="bg-transparent border-0 h-auto">
                  <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-0">
                    <motion.div
                      className="text-center text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                      animate={{
                        textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 25px ${titleGlowColor}`],
                      }}
                      transition={{ duration: 1.2, repeat: Infinity, repeatType: "mirror" }}
                    >
                      O que a Pinke pode fazer?
                    </motion.div>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 pt-0 text-center gap-3 sm:gap-4 h-auto">
                    <div className="space-y-3 sm:space-y-4 text-left w-full">
                      <motion.div
                        className="flex items-start gap-3 sm:gap-4"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 }}
                      >
                        <div className="p-1 sm:p-2 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full shadow-md">
                          <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-pink-500" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm sm:text-base">Gerar Documentos</h4>
                          <p className="text-xs sm:text-sm text-muted-foreground">Crie relatórios, resumos e artigos completos em formato .docx e .pdf.</p>
                        </div>
                      </motion.div>
                      <motion.div
                        className="flex items-start gap-3 sm:gap-4"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                      >
                        <div className="p-1 sm:p-2 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-full shadow-md">
                          <FileImage className="w-5 h-5 sm:w-6 sm:h-6 text-purple-500" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm sm:text-base">Criar Imagens</h4>
                          <p className="text-xs sm:text-sm text-muted-foreground">Transforme sua foto de perfil em personagens, avatares e muito mais.</p>
                        </div>
                      </motion.div>
                      <motion.div
                        className="flex items-start gap-3 sm:gap-4"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.3 }}
                      >
                        <div className="p-1 sm:p-2 bg-gradient-to-br from-blue-500/20 to-pink-500/20 rounded-full shadow-md">
                          <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm sm:text-base">Modos de Chat</h4>
                          <p className="text-xs sm:text-sm text-muted-foreground">Alterne entre os modos <span className="font-bold">Estudos</span>, <span className="font-bold">Negócios</span> e <span className="font-bold">Casual</span> para respostas personalizadas.</p>
                        </div>
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </CarouselItem>
            
            {/* Slide 3: Premium Plan */}
            <CarouselItem className="h-auto">
              <motion.div
                className="h-auto"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="bg-transparent border-0 h-auto">
                  <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center h-auto">
                    <motion.div
                      className="p-3 sm:p-4 bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-blue-500/30 rounded-full mb-3 sm:mb-4 shadow-lg"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity, repeatType: "mirror" }}
                    >
                      <Zap className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                    </motion.div>
                    <motion.h3
                      className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                      animate={{
                        textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 25px ${titleGlowColor}`],
                      }}
                      transition={{ duration: 1.2, repeat: Infinity, repeatType: "mirror" }}
                    >
                      Desbloqueie o Potencial Máximo
                    </motion.h3>
                    <p className="text-sm sm:text-base text-muted-foreground mt-2 mb-3 sm:mb-4">
                      Com o plano Premium, você tem uploads de arquivos ilimitados e suporte prioritário.
                    </p>
                    <p className="text-3xl sm:text-4xl font-bold mb-4 sm:mb-6">50 MZN<span className="text-base sm:text-lg font-normal text-muted-foreground">/mês</span></p>
                    <Button 
                      onClick={handleUpgrade} 
                      className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:from-pink-600 hover:via-purple-600 hover:to-blue-600 text-white shadow-md transition-all duration-300 text-sm sm:text-base"
                    >
                      Pagar com WhatsApp
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </CarouselItem>

          </CarouselContent>
          {current !== 3 && <CarouselNext className="right-1 sm:right-2 bg-background/50 hover:bg-background/70 size-8 sm:size-10" />}
          {current !== 1 && <CarouselPrevious className="left-1 sm:left-2 bg-background/50 hover:bg-background/70 size-8 sm:size-10" />}
        </Carousel>
        <div className="flex justify-center p-3 sm:p-4">
          {current === 3 ? (
            <Button 
              variant="outline" 
              onClick={handleClose}
              className="border-primary/50 hover:bg-primary/10 transition-all text-sm sm:text-base px-3 sm:px-4 py-1 sm:py-2"
            >
              Concluir
            </Button>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              {Array.from({ length: count }).map((_, i) => (
                <motion.div
                  key={i}
                  className={`h-1.5 sm:h-2 rounded-full transition-all ${
                    current === i + 1 ? 'w-3 sm:w-4 bg-gradient-to-r from-pink-500 to-purple-500' : 'w-1.5 sm:w-2 bg-muted'
                  }`}
                  animate={{ scale: current === i + 1 ? 1.2 : 1 }}
                  transition={{ duration: 0.3 }}
                />
              ))}
            </div>
          )}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
