import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { initializeFirestore, getFirestore, Firestore, CACHE_SIZE_UNLIMITED } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyACgS6R0diAEiTHdA5VdAxcHliBkU2vSUQ",
  authDomain: "play-app-f9766.firebaseapp.com",
  projectId: "play-app-f9766",
  storageBucket: "play-app-f9766.firebasestorage.app",
  messagingSenderId: "255162633360",
  appId: "1:255162633360:web:fc5767764044bb980adc15",
};

let app;
let db: Firestore;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  
  db = initializeFirestore(app, {
    cacheSizeBytes: Platform.OS === 'web' ? CACHE_SIZE_UNLIMITED : 40000000,
    experimentalForceLongPolling: Platform.OS === 'web',
    ignoreUndefinedProperties: true,
  });
} else {
  app = getApp();
  db = getFirestore(app);
}

const auth: Auth = getAuth(app);

export { auth, db };
