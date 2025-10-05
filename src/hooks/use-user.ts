
'use client';

import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc } from 'firebase/firestore';

// Add isLoading to the return type of the hook
export type UseUserHookResult = (User & { isLoading: boolean }) | null;

export const useUser = (): UseUserHookResult => {
  const { user: authUser, isUserLoading, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  const isLoading = isUserLoading || (!!authUser && isDocLoading);

  // If the initial auth state is loading, or we have an auth user but are still fetching their document,
  // return a loading state. This provides a clear "loading" signal to consumers.
  if (isLoading) {
      return { 
          uid: '', name: '', email: '', avatar: '', role: 'Lapangan', 
          isLoading: true 
      };
  }

  // If auth has loaded and there's no authenticated user, they are logged out.
  if (!authUser) {
    return null;
  }
  
  // If we have an auth user but their document doesn't exist (e.g., new registration incomplete),
  // we can return a partial user object or null. Returning null is safer.
  if (!userDoc) {
    // This can happen briefly after registration before the user doc is created.
    // Returning a loading state here prevents a flash of a "logged out" state.
    return { 
        uid: authUser.uid, name: authUser.displayName || 'Loading...', email: authUser.email || '', avatar: '', role: 'Lapangan', 
        isLoading: true 
    };
  }

  // If we have both auth user and their Firestore document, combine them.
  const combinedUser: User & { isLoading: boolean } = {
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
    isLoading: false, // Explicitly false as we have all data
  };

  return combinedUser;
};
