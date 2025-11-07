'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '@/hooks/useAdmin';
import { useCollection, useFirestore, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  isVerified?: boolean;
}

export default function AdminPage() {
  const router = useRouter();
  const { isAdmin, isUserLoading } = useAdmin();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [verifyingUserId, setVerifyingUserId] = useState<string | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!isAdmin || !firestore) return null;
    return collection(firestore, 'users');
  }, [isAdmin, firestore]);

  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  useEffect(() => {
    if (!isUserLoading && !isAdmin) {
      router.push('/');
    }
  }, [isAdmin, isUserLoading, router]);

  const handleVerifyUser = async (userId: string) => {
    setVerifyingUserId(userId);
    try {
      const userRef = doc(firestore, 'users', userId);
      await setDocumentNonBlocking(userRef, { isVerified: true }, { merge: true });
      toast({
        title: 'Usuário Verificado!',
        description: 'O usuário agora tem acesso a uploads ilimitados.',
      });
    } catch (error) {
      console.error('Error verifying user:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao verificar',
        description: 'Não foi possível atualizar o status do usuário.',
      });
    } finally {
      setVerifyingUserId(null);
    }
  };

  if (isUserLoading || !isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Verificando permissões...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button variant="ghost" onClick={() => router.push('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar ao Chat
            </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Painel do Administrador</CardTitle>
          </CardHeader>
          <CardContent>
            <h2 className="text-xl font-semibold mb-4">Usuários Cadastrados</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingUsers && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center">
                      Carregando usuários...
                    </TableCell>
                  </TableRow>
                )}
                {users && users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={user.photoURL} alt={user.name} />
                          <AvatarFallback>{user.name?.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex items-center gap-2">
                           <span>{user.name}</span>
                           {user.email === 'brunomuhacha97@gmail.com' && <Badge>Admin</Badge>}
                           {user.isVerified && <Badge variant="secondary" className="border-green-500/50 text-green-600 dark:text-green-400">Verificado</Badge>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell className="text-right">
                       {user.isVerified ? (
                        <Button variant="outline" size="sm" disabled>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Verificado
                        </Button>
                      ) : (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleVerifyUser(user.id)}
                          disabled={verifyingUserId === user.id}
                        >
                          {verifyingUserId === user.id ? 'Verificando...' : 'Verificar'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
