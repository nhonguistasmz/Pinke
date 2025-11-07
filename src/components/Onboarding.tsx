'use client';

import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from './ui/button';
import {
  FileText,
  FileImage,
  Sparkles,
  Zap,
} from 'lucide-react';
import PinkeLogo from './PinkeLogo';
import { motion } from 'framer-motion';

const ONBOARDING_VERSION = 'v3'; // Incremented version to show again
const ONBOARDING_KEY = `onboarding_${ONBOARDING_VERSION}_completed`;

export function Onboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [titleGlowColor, setTitleGlowColor] = useState('hsl(280, 100%, 60%)');

  useEffect(() => {
    const seen = localStorage.getItem(ONBOARDING_KEY);
    if (!seen) setShowOnboarding(true);
  }, []);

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
      <AlertDialogContent className="w-[90vw] max-w-lg max-h-[95vh] overflow-y-auto p-0 border border-white/10 bg-gradient-to-br from-background/70 via-background/50 to-background/30 backdrop-blur-2xl shadow-[0_0_25px_rgba(255,255,255,0.1)] rounded-3xl transition-all duration-500">
        <AlertDialogHeader>
          <AlertDialogTitle className="sr-only">Introdução à Pinke AI</AlertDialogTitle>
        </AlertDialogHeader>

        <motion.div
          className="flex flex-col p-6 sm:p-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          {/* Welcome Section */}
          <div className="flex flex-col items-center text-center mb-6">
            <motion.div
              className="p-3 bg-gradient-to-br from-pink-500/40 via-purple-500/40 to-blue-500/40 rounded-full shadow-lg mb-4"
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            >
              <PinkeLogo className="w-16 h-16" />
            </motion.div>
            <motion.h3
              className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
              animate={{ textShadow: [`0 0 10px ${titleGlowColor}`, `0 0 30px ${titleGlowColor}`] }}
              transition={{ duration: 1.5, repeat: Infinity, repeatType: 'mirror' }}
            >
              Bem-vindo(a) à Pinke!
            </motion.h3>
            <p className="text-muted-foreground text-sm mt-2 max-w-sm">
              Sua assistente de IA para estudos, negócios e conversas casuais.
            </p>
          </div>

          {/* Features Section */}
          <div className="space-y-4 my-6">
             <h4 className="text-center font-semibold text-lg">O que eu posso fazer?</h4>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                    <FileText className="text-pink-500 w-5 h-5 shrink-0" />
                    <span>Gerar Documentos</span>
                </div>
                 <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                    <FileImage className="text-purple-500 w-5 h-5 shrink-0" />
                    <span>Criar Imagens</span>
                </div>
                 <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                    <Sparkles className="text-blue-500 w-5 h-5 shrink-0" />
                    <span>Modos de Chat</span>
                </div>
             </div>
          </div>
          
          {/* Premium Section */}
          <div className="bg-white/5 p-4 rounded-xl text-center my-6">
            <div className="flex items-center justify-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-primary" />
                <h4 className="text-lg font-bold">Plano Premium</h4>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Uploads ilimitados e suporte prioritário.
            </p>
            <p className="text-2xl font-bold mb-4">
              50 MZN<span className="text-sm font-normal text-muted-foreground">/mês</span>
            </p>
            <Button
              onClick={handleUpgrade}
              className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:opacity-90 text-white shadow-lg text-sm transition-all"
            >
              Pagar com WhatsApp
            </Button>
          </div>

          {/* Close button */}
          <div className="flex justify-center items-center mt-6">
            <Button
              variant="outline"
              onClick={handleClose}
              className="border-primary/40 hover:bg-primary/10 transition-all px-6 text-sm"
            >
              Começar
            </Button>
          </div>
        </motion.div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
