
'use client';

import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc } from 'firebase/firestore';

// Add isLoading to the return type of the hook
export interface UseUserHookResult {
  user: (User & { isLoading: false }) | null;
  isUserLoading: boolean;
}

export const useUser = (): UseUserHookResult => {
  const { user: authUser, isUserLoading: isAuthLoading, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  const isUserLoading = isAuthLoading || (!!authUser && isDocLoading);

  // If auth is loading, or we have an auth user but their doc is still loading,
  // then the overall user state is loading.
  if (isUserLoading) {
    return { user: null, isUserLoading: true };
  }

  // If auth has loaded and there's no user, they are logged out.
  if (!authUser) {
    return { user: null, isUserLoading: false };
  }
  
  // If we have an auth user but their document doesn't exist (e.g., new registration incomplete),
  // treat them as logged in but with partial data. This can be handled downstream if needed.
  if (!userDoc) {
    const partialUser: User & { isLoading: false } = {
        uid: authUser.uid,
        email: authUser.email || '',
        name: authUser.displayName || 'New User',
        avatar: authUser.photoURL || '',
        role: 'Lapangan', // Default role
        isLoading: false,
    };
    return { user: partialUser, isUserLoading: false };
  }

  // If we have both auth user and their Firestore document, combine them.
  const combinedUser: User & { isLoading: false } = {
    uid: authUser.uid,
    email: authUser.email || userDoc.email,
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

  return { user: combinedUser, isUserLoading: false };
};
