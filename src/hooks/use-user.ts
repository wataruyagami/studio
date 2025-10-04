
'use client';

import { useEffect, useState } from 'react';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import type { User as AuthUser } from 'firebase/auth';
import type { User } from '@/lib/types';
import { doc, getFirestore } from 'firebase/firestore';

export const useUser = (): User | null => {
  const { user: authUser, isUserLoading, firestore } = useFirebase();
  const [profile, setProfile] = useState<User | null>(null);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser?.uid) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser?.uid]);

  const { data: userDoc, isLoading: isDocLoading } = useDoc<User>(userDocRef);

  useEffect(() => {
    if (isUserLoading || isDocLoading) {
      setProfile(null);
      return;
    }

    if (authUser && userDoc) {
      const combinedUser: User = {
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
        lastLogin: userDoc.lastLogin
      };
      setProfile(combinedUser);
    } else {
      setProfile(null);
    }
  }, [authUser, userDoc, isUserLoading, isDocLoading]);

  return profile;
};
