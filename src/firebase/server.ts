'use server';

import {initializeApp, getApp, getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

const app =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        // projectId, etc. will be inferred from the environment
      });

export const auth = getAuth(app);
export const firestore = getFirestore(app);
