'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking, useAuth } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase/provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const profileSchema = z.object({
  name: z.string().min(2, { message: 'O nome deve ter pelo menos 2 caracteres.' }),
  email: z.string().email().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface UserProfileData {
  name: string;
  email: string;
  photoURL?: string;
  isVerified?: boolean;
}

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userDocRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfileData>(userDocRef);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (userProfile) {
      reset({
        name: userProfile.name,
        email: userProfile.email,
      });
    }
  }, [userProfile, reset]);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;
  
    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (readerEvent) => {
        const img = new Image();
        img.src = readerEvent.target?.result as string;
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          const size = 512;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            setIsUploading(false);
            toast({
              variant: 'destructive',
              title: 'Erro ao processar imagem',
              description: 'Não foi possível obter o contexto do canvas.',
            });
            return;
          }
  
          // Scale and crop the image to fit 512x512
          const sourceWidth = img.width;
          const sourceHeight = img.height;
          const sourceSize = Math.min(sourceWidth, sourceHeight);
          const sourceX = (sourceWidth - sourceSize) / 2;
          const sourceY = (sourceHeight - sourceSize) / 2;
          
          ctx.drawImage(img, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size);
          
          const resizedPhotoURL = canvas.toDataURL(file.type);
  
          const userRef = doc(firestore, 'users', user.uid);
          await setDocumentNonBlocking(userRef, { photoURL: resizedPhotoURL }, { merge: true });
          
          toast({ title: 'Foto de perfil atualizada!' });
          setIsUploading(false);
        };
        img.onerror = () => {
          setIsUploading(false);
          toast({
            variant: 'destructive',
            title: 'Erro ao carregar imagem',
            description: 'O arquivo selecionado não pôde ser carregado como uma imagem.',
          });
        };
      };
      reader.onerror = (error) => {
        throw error;
      };
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao enviar foto',
        description: error.message,
      });
      setIsUploading(false);
    }
  };


  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    if (!user) return;
    setIsLoading(true);

    try {
      const userRef = doc(firestore, 'users', user.uid);
      await setDocumentNonBlocking(userRef, { name: data.name }, { merge: true });
      toast({ title: 'Perfil atualizado com sucesso!' });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao atualizar perfil',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    auth.signOut();
    router.push('/');
  };

  if (isUserLoading || isProfileLoading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Seu Perfil</CardTitle>
          <CardDescription>Atualize suas informações de perfil.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            <div className="flex flex-col items-center gap-4">
            <div className="relative group">
              <Avatar className="w-24 h-24 cursor-pointer" onClick={handleAvatarClick}>
                <AvatarImage src={userProfile?.photoURL} alt={userProfile?.name} />
                <AvatarFallback className="text-3xl">
                  {userProfile?.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={handleAvatarClick}>
                {isUploading ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Camera className="w-8 h-8 text-white" />
                )}
              </div>
            </div>
            {userProfile?.isVerified && (
                <Badge variant="secondary" className="border-green-500/50 text-green-600 dark:text-green-400">Verificado</Badge>
            )}
             <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/png, image/jpeg, image/gif"
            />
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                type="text"
                {...register('name')}
                defaultValue={userProfile?.name}
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                disabled
                value={userProfile?.email || user.email || ''}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || isUploading}>
              {isLoading ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
           <Button variant="ghost" className="w-full" onClick={() => router.push('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar ao Chat
          </Button>
          <Button variant="outline" className="w-full" onClick={handleLogout}>
            Sair
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
