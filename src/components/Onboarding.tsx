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
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from './ui/button';
import {
  FileText,
  FileImage,
  Sparkles,
  Zap,
} from 'lucide-react';
import PinkeLogo from './PinkeLogo';
import { motion } from 'framer-motion';

const ONBOARDING_VERSION = 'v2';
const ONBOARDING_KEY = `onboarding_${ONBOARDING_VERSION}_completed`;

export function Onboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);
  const [titleGlowColor, setTitleGlowColor] = useState('hsl(280, 100%, 60%)');

  useEffect(() => {
    const seen = localStorage.getItem(ONBOARDING_KEY);
    if (!seen) setShowOnboarding(true);
  }, []);

  useEffect(() => {
    if (!api) return;
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);
    api.on('select', () => setCurrent(api.selectedScrollSnap() + 1));
  }, [api]);

  useEffect(() => {
    const glowInterval = setInterval(() => {
      const hue = Math.floor(Math.random() * 360);
      setTitleGlowColor(`hsl(${hue}, 100%, 60%)`);
    }, 2500);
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

  if (!showOnboarding) return null;

  return (
    <AlertDialog open={showOnboarding} onOpenChange={setShowOnboarding}>
      <AlertDialogContent className="w-[90vw] max-w-md max-h-[90vh] overflow-y-auto p-0 border border-white/10 bg-gradient-to-br from-background/70 via-background/50 to-background/30 backdrop-blur-2xl shadow-[0_0_25px_rgba(255,255,255,0.1)] rounded-3xl sm:max-w-lg sm:p-2 transition-all duration-500">
        <AlertDialogHeader>
          <AlertDialogTitle className="sr-only">Introdução à Pinke AI</AlertDialogTitle>
        </AlertDialogHeader>

        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>

            {/* SLIDE 1 - Boas-vindas */}
            <CarouselItem>
              <motion.div
                className="flex flex-col items-center justify-center p-6 text-center"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                <motion.div
                  className="p-4 bg-gradient-to-br from-pink-500/40 via-purple-500/40 to-blue-500/40 rounded-full shadow-lg mb-6"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                >
                  <PinkeLogo className="w-20 h-20" />
                </motion.div>

                <motion.h3
                  className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                  animate={{
                    textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 30px ${titleGlowColor}`],
                  }}
                  transition={{ duration: 1.5, repeat: Infinity, repeatType: 'mirror' }}
                >
                  Bem-vindo(a) à Pinke!
                </motion.h3>

                <p className="text-muted-foreground text-sm mt-3 max-w-sm">
                  Sua assistente de IA para estudos, negócios e conversas casuais.
                </p>
              </motion.div>
            </CarouselItem>

            {/* SLIDE 2 - Funcionalidades */}
            <CarouselItem>
              <motion.div
                className="p-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
              >
                <Card className="bg-transparent border-0">
                  <CardHeader className="text-center">
                    <motion.h3
                      className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                      animate={{
                        textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 25px ${titleGlowColor}`],
                      }}
                      transition={{ duration: 1.5, repeat: Infinity, repeatType: 'mirror' }}
                    >
                      O que a Pinke pode fazer?
                    </motion.h3>
                  </CardHeader>

                  <CardContent className="space-y-5 mt-2">
                    {[
                      {
                        icon: <FileText className="text-pink-500" />,
                        title: 'Gerar Documentos',
                        text: 'Crie relatórios, resumos e artigos completos em .docx ou .pdf.',
                      },
                      {
                        icon: <FileImage className="text-purple-500" />,
                        title: 'Criar Imagens',
                        text: 'Transforme fotos em personagens e avatares personalizados.',
                      },
                      {
                        icon: <Sparkles className="text-blue-500" />,
                        title: 'Modos de Chat',
                        text: 'Alterne entre modos de Estudos, Negócios e Conversa Casual.',
                      },
                    ].map((item, i) => (
                      <motion.div
                        key={i}
                        className="flex items-start gap-3"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: i * 0.15 }}
                      >
                        <div className="p-2 bg-white/5 rounded-full shadow-inner">{item.icon}</div>
                        <div>
                          <h4 className="font-semibold text-sm">{item.title}</h4>
                          <p className="text-xs text-muted-foreground">{item.text}</p>
                        </div>
                      </motion.div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            </CarouselItem>

            {/* SLIDE 3 - Premium */}
            <CarouselItem>
              <motion.div
                className="flex flex-col items-center justify-center text-center p-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
              >
                <motion.div
                  className="p-4 bg-gradient-to-br from-pink-500/40 via-purple-500/40 to-blue-500/40 rounded-full mb-5 shadow-lg"
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, repeatType: 'mirror' }}
                >
                  <Zap className="w-10 h-10 text-primary" />
                </motion.div>

                <motion.h3
                  className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
                  animate={{
                    textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 25px ${titleGlowColor}`],
                  }}
                  transition={{ duration: 1.5, repeat: Infinity, repeatType: 'mirror' }}
                >
                  Desbloqueie o Potencial Máximo
                </motion.h3>

                <p className="text-muted-foreground text-sm mt-3 mb-5">
                  Plano Premium: uploads ilimitados e suporte prioritário.
                </p>

                <p className="text-4xl font-bold mb-4">
                  50 MZN<span className="text-base text-muted-foreground">/mês</span>
                </p>

                <Button
                  onClick={handleUpgrade}
                  className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:opacity-90 text-white shadow-lg text-sm py-2 transition-all"
                >
                  Pagar com WhatsApp
                </Button>
              </motion.div>
            </CarouselItem>
          </CarouselContent>

          {current !== 3 && (
            <CarouselNext className="right-2 bg-background/40 hover:bg-background/70 rounded-full size-9 transition-all" />
          )}
          {current !== 1 && (
            <CarouselPrevious className="left-2 bg-background/40 hover:bg-background/70 rounded-full size-9 transition-all" />
          )}
        </Carousel>

        {/* Indicators & Final Button */}
        <div className="flex justify-center items-center p-4">
          {current === 3 ? (
            <Button
              variant="outline"
              onClick={handleClose}
              className="border-primary/40 hover:bg-primary/10 transition-all px-4 py-2 text-sm"
            >
              Concluir
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              {Array.from({ length: count }).map((_, i) => (
                <motion.div
                  key={i}
                  className={`h-2 rounded-full ${
                    current === i + 1
                      ? 'w-5 bg-gradient-to-r from-pink-500 to-purple-500'
                      : 'w-2 bg-muted'
                  }`}
                  animate={{ scale: current === i + 1 ? 1.3 : 1 }}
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
