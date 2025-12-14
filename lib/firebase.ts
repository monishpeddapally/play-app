import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyACgS6R0diAEiTHdA5VdAxcHliBkU2vSUQ",
  authDomain: "play-app-f9766.firebaseapp.com",
  projectId: "play-app-f9766",
  storageBucket: "play-app-f9766.firebasestorage.app",
  messagingSenderId: "255162633360",
  appId: "1:255162633360:web:fc5767764044bb980adc15",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth: Auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
