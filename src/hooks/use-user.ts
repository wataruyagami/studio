'use client';

import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { useMemo } from 'react';

// Add isLoading to the return type of the hook
export interface UseUserHookResult {
  user: User | null;
  isUserLoading: boolean;
}

const CANONICAL_ROLES: Record<string, User['role']> = {
  pimpinan: 'Pimpinan',
  kanit: 'Kanit',
  staf: 'Staf',
  lapangan: 'Lapangan',
  admin: 'Admin',
};

const CANONICAL_SUBROLES: Record<string, NonNullable<User['subRole']>> = {
  kapolres: 'Kapolres',
  wakapolres: 'Wakapolres',
  'kabag ops': 'Kabag Ops',
  kabagops: 'Kabag Ops',
  kasat: 'Kasat',
};

export const useUser = (): UseUserHookResult => {
  const { user: authUser, isUserLoading: isAuthLoading, firestore } = useFirebase();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  // The final loading state depends on auth loading, userDocRef creation, and firestore doc loading.
  const isUserLoading = isAuthLoading || (!!authUser && (!userDocRef || isDocLoading));

  const user = useMemo(() => {
    if (isUserLoading) {
      return null;
    }
    if (!authUser) {
      return null;
    }
    if (!userDoc) {
      return {
        uid: authUser.uid,
        email: authUser.email || '',
        name: authUser.displayName || 'New User',
        avatar: authUser.photoURL || '',
        role: 'Lapangan', // Default role
      } as User;
    }
    
    const rawRoleKey = (userDoc.role || '').trim().toLowerCase();
    const role: User['role'] = CANONICAL_ROLES[rawRoleKey] || (userDoc.role as User['role']) || 'Lapangan';

    const rawSubRoleKey = (userDoc.subRole || '').trim().toLowerCase();
    const subRole = CANONICAL_SUBROLES[rawSubRoleKey] || userDoc.subRole;

    return {
      uid: authUser.uid,
      email: authUser.email || userDoc.email,
      name: userDoc.name || authUser.displayName || 'No Name',
      avatar: userDoc.avatar || authUser.photoURL || '',
      role,
      subRole,
      nrp: userDoc.nrp,
      pangkat: userDoc.pangkat,
      unit: userDoc.unit,
      satuan: userDoc.satuan,
      lastLogin: userDoc.lastLogin,
    } as User;
  }, [isUserLoading, authUser, userDoc]);

  return { user, isUserLoading };
};
