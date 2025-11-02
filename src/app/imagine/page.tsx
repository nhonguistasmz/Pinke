'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateImage } from '@/ai/flows/generate-image';
import Image from 'next/image';
import { ArrowLeft, Download, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function ImaginePage() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleGenerateImage = async () => {
    if (!prompt.trim()) {
      toast({
        variant: 'destructive',
        title: 'Prompt vazio',
        description: 'Por favor, digite algo para gerar uma imagem.',
      });
      return;
    }
    setIsLoading(true);
    setImageUrl('');
    try {
      const result = await generateImage({ prompt });
      setImageUrl(result.imageUrl);
    } catch (error) {
      console.error('Error generating image:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao gerar imagem',
        description: 'Não foi possível criar a imagem. Tente novamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `${prompt.slice(0, 20).replace(/\s/g, '_') || 'generated-image'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-screen bg-background p-4">
      <header className="flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="text-foreground/80" />
        </Button>
        <h1 className="text-2xl font-bold text-foreground">Imagine com a Pinke</h1>
        <div className="w-10"></div>
      </header>
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        {isLoading ? (
          <div className="flex flex-col items-center gap-4 text-primary">
            <Sparkles className="w-16 h-16 animate-spin" />
            <p>Gerando sua imagem, aguarde um momento...</p>
          </div>
        ) : imageUrl ? (
          <div className="relative w-full max-w-lg aspect-square">
            <Image src={imageUrl} alt={prompt} layout="fill" objectFit="contain" className="rounded-lg" />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center text-muted-foreground">
            <Sparkles className="w-24 h-24 mb-4 text-primary/50" />
            <p className="max-w-md">
              Digite uma descrição no campo abaixo e veja a mágica acontecer. A Pinke irá gerar uma imagem única para você.
            </p>
          </div>
        )}
      </div>
      <div className="p-4 pt-0 space-y-4">
        {imageUrl && !isLoading && (
          <Button onClick={handleDownload} className="w-full">
            <Download className="mr-2" />
            Baixar Imagem
          </Button>
        )}
        <div className="relative">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex: um astronauta surfando em uma onda cósmica"
            className="w-full h-12 pr-24 rounded-full bg-muted focus-visible:ring-primary"
            disabled={isLoading}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerateImage()}
          />
          <Button
            onClick={handleGenerateImage}
            disabled={isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full"
          >
            <Sparkles className="mr-2" />
            Gerar
          </Button>
        </div>
      </div>
    </div>
  );
}
