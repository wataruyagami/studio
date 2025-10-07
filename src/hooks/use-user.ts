
'use client';

import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc } from 'firebase/firestore';

// Add isLoading to the return type of the hook
export interface UseUserHookResult {
  user: User | null;
  isUserLoading: boolean;
}

export const useUser = (): UseUserHookResult => {
  const { user: authUser, isUserLoading: isAuthLoading, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  // The final loading state depends on both auth and firestore doc loading.
  const isUserLoading = isAuthLoading || (!!authUser && isDocLoading);

  // If we are still loading either auth or the user document, return loading state.
  if (isUserLoading) {
    return { user: null, isUserLoading: true };
  }

  // If auth has finished and there's no user, they are logged out.
  if (!authUser) {
    return { user: null, isUserLoading: false };
  }
  
  // If we have an auth user but their Firestore document doesn't exist.
  if (!userDoc) {
     const partialUser: User = {
        uid: authUser.uid,
        email: authUser.email || '',
        name: authUser.displayName || 'New User',
        avatar: authUser.photoURL || '',
        role: 'Lapangan', // Default role
    };
    return { user: partialUser, isUserLoading: false };
  }

  // If we have both, combine them into a full user object.
  const combinedUser: User = {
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
  };

  return { user: combinedUser, isUserLoading: false };
};
