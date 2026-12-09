
import {initializeApp, getApp, getApps} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

const app =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        projectId:
          process.env.FIREBASE_PROJECT_ID ||
          process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
          'studio-7050084680-2c4aa',
      });

export const auth = getAuth(app);
export const firestore = getFirestore(app);
