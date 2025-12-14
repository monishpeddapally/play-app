import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  stats: {
    games: number;
    hours: number;
    level: string;
  };
}

export const [UserProvider, useUser] = createContextHook(() => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      console.log('Auth state changed:', firebaseUser?.uid);
      
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserProfile;
            console.log('User data loaded:', userData);
            setUser(userData);
            setIsGuest(false);
            await AsyncStorage.setItem('user', JSON.stringify(userData));
          } else {
            console.log('User document not found, creating basic profile');
            const basicUser: UserProfile = {
              id: firebaseUser.uid,
              name: firebaseUser.email?.split('@')[0] || 'User',
              email: firebaseUser.email || '',
              stats: {
                games: 0,
                hours: 0,
                level: 'Beginner',
              },
            };
            setUser(basicUser);
            setIsGuest(false);
            await AsyncStorage.setItem('user', JSON.stringify(basicUser));
          }
        } catch (error) {
          console.error('Error loading user data:', error);
          const basicUser: UserProfile = {
            id: firebaseUser.uid,
            name: firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
            stats: {
              games: 0,
              hours: 0,
              level: 'Beginner',
            },
          };
          setUser(basicUser);
          setIsGuest(false);
          await AsyncStorage.setItem('user', JSON.stringify(basicUser));
        }
      } else {
        const stored = await AsyncStorage.getItem('user');
        if (stored) {
          setUser(JSON.parse(stored));
          setIsGuest(true);
        } else {
          setUser(null);
          setIsGuest(true);
        }
      }
      
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log('Sign in successful');
    } catch (error: any) {
      console.error('Error signing in:', error);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    console.log('Starting sign up...');
    setIsAuthenticating(true);
    
    try {
      console.log('Creating user with Firebase Auth...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      console.log('Firebase user created:', firebaseUser.uid);
      
      const newUser: UserProfile = {
        id: firebaseUser.uid,
        name,
        email,
        stats: {
          games: 0,
          hours: 0,
          level: 'Beginner',
        },
      };
      
      console.log('Saving user data to Firestore...');
      await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
      console.log('Sign up successful!');
    } catch (error: any) {
      console.error('Sign up error:', error.code, error.message);
      throw error;
    } finally {
      console.log('Resetting auth state');
      setIsAuthenticating(false);
    }
  };

  const continueAsGuest = async () => {
    setIsGuest(true);
    setIsLoading(false);
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      await AsyncStorage.removeItem('user');
      setUser(null);
      setIsGuest(true);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user || !auth.currentUser) return;
    
    try {
      const updatedUser = { ...user, ...updates };
      await setDoc(doc(db, 'users', auth.currentUser.uid), updatedUser);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  return {
    user,
    isGuest,
    isSignedIn: !isGuest && user !== null,
    isLoading,
    isAuthenticating,
    signIn,
    signUp,
    signOut,
    continueAsGuest,
    updateProfile,
  };
});
