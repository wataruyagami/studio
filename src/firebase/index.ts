'use client';

import { getFirebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore'

// IMPORTANT: DO NOT MODIFY THIS FUNCTION (unless fixing critical client crashes)
export function initializeFirebase() {
  if (!getApps().length) {
    let firebaseApp;
    let auth;
    let firestore;
    try {
      // Attempt to initialize via Firebase App Hosting environment variables
      firebaseApp = initializeApp();
      
      // Eagerly test if getAuth throws an error (e.g. auth/invalid-api-key)
      // This happens if App Hosting config was injected but is missing the apiKey.
      auth = getAuth(firebaseApp);
      firestore = getFirestore(firebaseApp);
      
      return { firebaseApp, auth, firestore };
    } catch (e) {
      if (process.env.NODE_ENV === "production") {
        console.warn('Automatic initialization failed. Falling back to explicit firebase config.', e);
      }
      
      const firebaseConfig = getFirebaseConfig();
      
      // If initializeApp() succeeded but getAuth() failed, the [DEFAULT] app exists but is invalid.
      // We cannot easily delete it synchronously, so we initialize a named app instead.
      firebaseApp = initializeApp(firebaseConfig, firebaseApp ? "fallback-app" : undefined);
      
      return {
        firebaseApp,
        auth: getAuth(firebaseApp),
        firestore: getFirestore(firebaseApp)
      };
    }
  }

  // If already initialized
  const app = getApps()[0]; // Use the first available app (could be [DEFAULT] or fallback-app)
  return {
    firebaseApp: app,
    auth: getAuth(app),
    firestore: getFirestore(app)
  };
}

export function getSdks(firebaseApp: FirebaseApp) {
  return {
    firebaseApp,
    auth: getAuth(firebaseApp),
    firestore: getFirestore(firebaseApp)
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
