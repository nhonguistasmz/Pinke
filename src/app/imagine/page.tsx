'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateImage } from '@/ai/flows/generate-image';
import Image from 'next/image';
import { ArrowLeft, Download, Sparkles, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface UserProfileData {
    name: string;
    email: string;
    photoURL?: string;
  }

export default function ImaginePage() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile } = useDoc<UserProfileData>(userDocRef);

  const handleGenerateImage = async () => {
    if (!prompt.trim()) {
      toast({
        variant: 'destructive',
        title: 'Prompt vazio',
        description: 'Por favor, digite algo para gerar uma imagem.',
      });
      return;
    }
    if (!userProfile?.photoURL) {
        toast({
            variant: 'destructive',
            title: 'Foto de perfil necessária',
            description: 'Você precisa de uma foto de perfil para usar a função Imagine.',
        });
        return;
    }

    setIsLoading(true);
    // Keep the old image while loading
    // setImageUrl(''); 
    try {
      const result = await generateImage({ prompt, photoDataUri: userProfile.photoURL });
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
    const urlToDownload = imageUrl || userProfile?.photoURL;
    if (!urlToDownload) return;
    const link = document.createElement('a');
    link.href = urlToDownload;
    link.download = `${prompt.slice(0, 20).replace(/\s/g, '_') || 'generated-image'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayUrl = imageUrl || userProfile?.photoURL;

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
        ) : displayUrl ? (
          <div className="relative w-full max-w-lg aspect-square">
            <Image src={displayUrl} alt={prompt || "Imagem do perfil"} layout="fill" objectFit="contain" className="rounded-lg" />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center text-muted-foreground">
            <User className="w-24 h-24 mb-4 text-primary/50" />
             <Alert variant="destructive" className="max-w-md">
              <AlertTitle>Foto de Perfil Necessária</AlertTitle>
              <AlertDescription>
                A função "Imagine" usa sua foto de perfil como base. Por favor, adicione uma foto ao seu perfil para começar a criar.
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
      <div className="p-4 pt-0 space-y-4">
        {displayUrl && (
          <Button onClick={handleDownload} className="w-full" disabled={isLoading}>
            <Download className="mr-2" />
            Baixar Imagem
          </Button>
        )}
        <div className="relative">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex: me transforme em um personagem de anime..."
            className="w-full h-12 pr-24 rounded-full bg-muted focus-visible:ring-primary"
            disabled={isLoading || !userProfile?.photoURL}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerateImage()}
          />
          <Button
            onClick={handleGenerateImage}
            disabled={isLoading || !userProfile?.photoURL}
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
