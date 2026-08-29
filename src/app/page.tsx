'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getDefaultRouteForUser } from '@/lib/role-permissions';

export default function Home() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading) {
      router.replace(getDefaultRouteForUser(user));
    }
  }, [user, isUserLoading, router]);

  return null;
}


