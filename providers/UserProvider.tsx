import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';

export interface UserProfile {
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

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const authState = await AsyncStorage.getItem('authState');
      if (authState === 'signed_in') {
        const stored = await AsyncStorage.getItem('user');
        if (stored) {
          setUser(JSON.parse(stored));
          setIsGuest(false);
        }
      }
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const newUser: UserProfile = {
        name: email.split('@')[0],
        email,
        stats: {
          games: 0,
          hours: 0,
          level: 'Beginner',
        },
      };
      
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
      await AsyncStorage.setItem('authState', 'signed_in');
      setUser(newUser);
      setIsGuest(false);
    } catch (error) {
      console.error('Error signing in:', error);
      throw error;
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    try {
      const newUser: UserProfile = {
        name,
        email,
        stats: {
          games: 0,
          hours: 0,
          level: 'Beginner',
        },
      };
      
      await AsyncStorage.setItem('user', JSON.stringify(newUser));
      await AsyncStorage.setItem('authState', 'signed_in');
      setUser(newUser);
      setIsGuest(false);
    } catch (error) {
      console.error('Error signing up:', error);
      throw error;
    }
  };

  const continueAsGuest = () => {
    setIsGuest(true);
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('authState');
      setUser(null);
      setIsGuest(true);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    
    try {
      const updatedUser = { ...user, ...updates };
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
    signIn,
    signUp,
    signOut,
    continueAsGuest,
    updateProfile,
  };
});
