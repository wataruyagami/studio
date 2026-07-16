'use client';

import React, { useState, useEffect, type ReactNode } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  const [firebaseServices, setFirebaseServices] = useState<any>({
    firebaseApp: null,
    auth: null,
    firestore: null,
  });
  
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    try {
      // Initialize Firebase on the client side, after mount.
      const services = initializeFirebase();
      setFirebaseServices(services);
    } catch (error) {
      console.error("Failed to initialize Firebase on the client:", error);
    }
  }, []);

  // During SSR and first client hydration render, we pass null services.
  // The FirebaseProvider will default isUserLoading to true, so the AppBody renders skeletons.
  // We use the empty object `{}` fallback ONLY for the hook validations in useFirebase.
  
  // We also must ensure that the Context values match the structure expected.
  const authMock = isClient ? firebaseServices.auth : ({} as any);
  const firestoreMock = isClient ? firebaseServices.firestore : ({} as any);
  const appMock = isClient ? firebaseServices.firebaseApp : ({} as any);

  return (
    <FirebaseProvider
      firebaseApp={appMock}
      auth={authMock}
      firestore={firestoreMock}
    >
      {children}
    </FirebaseProvider>
  );
}