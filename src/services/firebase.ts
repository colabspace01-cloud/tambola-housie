import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase, type Database } from 'firebase/database';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function isConfiguredValue(val?: string): boolean {
  if (!val) return false;
  if (val.trim().length === 0) return false;
  if (val.includes('your_firebase') || val.includes('your_project_id') || val.includes('your_sender')) {
    return false;
  }
  return true;
}

export const isFirebaseConfigured: boolean =
  isConfiguredValue(firebaseConfig.apiKey) &&
  isConfiguredValue(firebaseConfig.authDomain) &&
  isConfiguredValue(firebaseConfig.databaseURL) &&
  isConfiguredValue(firebaseConfig.projectId) &&
  isConfiguredValue(firebaseConfig.appId);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Database | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;

export function getFirebaseServices(): {
  app: FirebaseApp;
  auth: Auth;
  db: Database;
  functions: Functions;
} | null {
  if (!isFirebaseConfigured) return null;

  if (!appInstance) {
    appInstance = initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    dbInstance = getDatabase(appInstance);
    const region = import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || 'asia-south1';
    functionsInstance = getFunctions(appInstance, region);

    if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' && !emulatorsConnected) {
      connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectDatabaseEmulator(dbInstance, '127.0.0.1', 9000);
      connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001);
      emulatorsConnected = true;
    }
  }

  return {
    app: appInstance,
    auth: authInstance!,
    db: dbInstance!,
    functions: functionsInstance!,
  };
}

export const FIREBASE_MISSING_KEYS: string[] = (
  [
    ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
    ['VITE_FIREBASE_DATABASE_URL', firebaseConfig.databaseURL],
    ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
  ] as const
)
  .filter(([, val]) => !isConfiguredValue(val))
  .map(([key]) => key);
