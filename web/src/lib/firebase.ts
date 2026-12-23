import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';

// الإعدادات تأتي من متغيرات البيئة (ملف .env.local)، ولا تُكتب في الكود.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// منطقة الدوال: الدمام (قرار المعمارية، القسم 14)
export const FUNCTIONS_REGION = 'me-central2';

const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === 'true';
let emulatorsConnected = false;

export function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}

function connectEmulatorsOnce(auth: Auth, db: Firestore, fns: Functions) {
  if (!useEmulators || emulatorsConnected) return;
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  emulatorsConnected = true;
}

export function getFirebase() {
  const app = getFirebaseApp();
  const auth = getAuth(app);
  const db = getFirestore(app);
  const fns = getFunctions(app, FUNCTIONS_REGION);
  connectEmulatorsOnce(auth, db, fns);
  return { app, auth, db, fns };
}
