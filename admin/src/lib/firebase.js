import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
const firebaseConfig = {
  projectId: "gen-lang-client-0097550026",
  appId: "1:138484115296:web:9f528f4ba20dad4a146005",
  apiKey: "AIzaSyAOXWEBbvUrx4He-AMvk54icLy8ZkDbBsE",
  authDomain: "gen-lang-client-0097550026.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-f490b544-a497-4bd8-8fdc-a2c4c4a99090",
  storageBucket: "gen-lang-client-0097550026.firebasestorage.app",
  messagingSenderId: "138484115296",
  measurementId: ""
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
