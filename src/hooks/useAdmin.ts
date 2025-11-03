'use client';

import { useUser } from '@/firebase';

const ADMIN_EMAIL = 'brunomuhacha97@gmail.com';

export function useAdmin() {
  const { user, isUserLoading } = useUser();

  const isAdmin = !isUserLoading && user?.email === ADMIN_EMAIL;

  return { isAdmin, isUserLoading };
}
