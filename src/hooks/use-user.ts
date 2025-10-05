
'use client';

import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc } from 'firebase/firestore';

export const useUser = (): (User & { isLoading: boolean }) | null => {
  const { user: authUser, isUserLoading, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  const isLoading = isUserLoading || isDocLoading;

  if (isLoading) {
      return { 
          uid: '', name: '', email: '', avatar: '', role: 'Lapangan', 
          isLoading: true 
      };
  }

  if (!authUser || !userDoc) {
    return null;
  }

  const combinedUser: User & { isLoading: boolean } = {
    uid: authUser.uid,
    email: authUser.email || userDoc.email, // Prefer auth email, fallback to doc
    name: userDoc.name || authUser.displayName || 'No Name',
    avatar: userDoc.avatar || authUser.photoURL || '',
    role: userDoc.role,
    subRole: userDoc.subRole,
    nrp: userDoc.nrp,
    pangkat: userDoc.pangkat,
    unit: userDoc.unit,
    satuan: userDoc.satuan,
    lastLogin: userDoc.lastLogin,
    isLoading: false,
  };

  return combinedUser;
};
