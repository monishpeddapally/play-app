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
      console.log('Auth state changed:', firebaseUser?.uid || 'null');
      
      if (firebaseUser) {
        console.log('Firebase user found, loading profile...');
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const userProfile: UserProfile = {
              id: firebaseUser.uid,
              name: userData.name,
              email: userData.email,
              stats: userData.stats,
            };
            console.log('User profile loaded:', userProfile);
            setUser(userProfile);
            setIsGuest(false);
            await AsyncStorage.setItem('user', JSON.stringify(userProfile));
            await AsyncStorage.setItem('isAuthenticated', 'true');
          } else {
            console.log('User document not found in Firestore');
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
            await AsyncStorage.setItem('isAuthenticated', 'true');
          }
        } catch (error) {
          console.error('Error loading user data from Firestore:', error);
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
          await AsyncStorage.setItem('isAuthenticated', 'true');
        }
      } else {
        console.log('No Firebase user, checking local storage...');
        await AsyncStorage.removeItem('isAuthenticated');
        setUser(null);
        setIsGuest(true);
      }
      
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      console.log('Signing in with email:', email);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('Sign in successful, user ID:', userCredential.user.uid);
      setIsAuthenticating(false);
    } catch (error: any) {
      console.error('Sign in error:', error.code, error.message);
      setIsAuthenticating(false);
      throw error;
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    console.log('Starting sign up for:', email);
    setIsAuthenticating(true);
    
    try {
      console.log('Creating Firebase Auth user...');
      const userCredential = await Promise.race([
        createUserWithEmailAndPassword(auth, email, password),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Auth timeout - please check your connection')), 15000)
        )
      ]) as any;
      
      const firebaseUser = userCredential.user;
      console.log('Firebase user created with ID:', firebaseUser.uid);
      
      const newUser = {
        name,
        email,
        stats: {
          games: 0,
          hours: 0,
          level: 'Beginner',
        },
        createdAt: new Date().toISOString(),
      };
      
      console.log('Saving user profile to Firestore...');
      await Promise.race([
        setDoc(doc(db, 'users', firebaseUser.uid), newUser),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Firestore timeout - please check your connection')), 15000)
        )
      ]);
      console.log('User profile saved successfully!');
    } catch (error: any) {
      console.error('Sign up error:', error.code || 'NO_CODE', '-', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const continueAsGuest = async () => {
    console.log('Continuing as guest');
    setIsGuest(true);
    setUser(null);
    setIsLoading(false);
  };

  const signOut = async () => {
    try {
      console.log('Signing out...');
      await firebaseSignOut(auth);
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('isAuthenticated');
      setUser(null);
      setIsGuest(true);
      console.log('Sign out successful');
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user || !auth.currentUser) {
      console.log('Cannot update profile: no user or not authenticated');
      return;
    }
    
    try {
      console.log('Updating profile:', updates);
      const updatedUser = { ...user, ...updates };
      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        name: updatedUser.name,
        email: updatedUser.email,
        stats: updatedUser.stats,
      });
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      console.log('Profile updated successfully');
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
