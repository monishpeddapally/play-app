import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQueryClient } from '@tanstack/react-query';
import { signInWithPhoneNumber, verifyPhoneOtp } from '@/lib/auth';
import { getUser, updateUser as dbUpdateUser, getSupabase } from '@/backend/db';

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

function debugLog(...args: unknown[]) {
  if (isDev) {
    console.log(...args);
  }
}

export interface UserProfile {
  id: string;
  name: string;
  // Legacy column — nullable since Play is phone-only. Kept so OAuth flows
  // (if ever enabled) can still store a real address.
  email?: string | null;
  phone?: string;
  role?: string;
  avatar_id?: string;
  primary_role?: string;
  batting_position?: string;
  bowling_type?: string;
  fielding_position?: string;
  skill_level?: string;
  onboarding_completed?: boolean;
  reliability_score?: number;
  games_played?: number;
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
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user');
      const isAuthenticated = await AsyncStorage.getItem('isAuthenticated');
      const existingToken = await AsyncStorage.getItem('authToken');
      debugLog('Loaded auth state from storage', { isAuthenticated, hasToken: !!existingToken });
      
      if (storedUser && isAuthenticated === 'true') {
        let userData: UserProfile;
        try {
          userData = JSON.parse(storedUser);
        } catch (parseError) {
          console.warn('Failed to parse stored user, clearing auth state:', parseError);
          await AsyncStorage.removeItem('user');
          await AsyncStorage.removeItem('isAuthenticated');
          await AsyncStorage.removeItem('authToken');
          setIsGuest(true);
          setIsLoading(false);
          return;
        }
        debugLog('User loaded from storage');
        
        // Use cached data, don't block on DB fetch
        setUser(userData);
        setIsGuest(false);
        
        // Try to refresh from DB in background (non-blocking)
        getUser(userData.id)
          .then(async (freshUser) => {
            if (freshUser) {
              debugLog('Refreshed user from DB');
              const profile: UserProfile = {
                id: freshUser.id,
                name: freshUser.name,
                email: freshUser.email,
                phone: freshUser.phone || userData.phone,
                role: freshUser.role,
                avatar_id: freshUser.avatar_id,
                primary_role: freshUser.primary_role,
                batting_position: freshUser.batting_position,
                bowling_type: freshUser.bowling_type,
                fielding_position: freshUser.fielding_position,
                skill_level: freshUser.skill_level,
                onboarding_completed: !!freshUser.onboarding_completed,
                reliability_score: freshUser.reliability_score,
                games_played: freshUser.games_played,
                stats: freshUser.stats || { games: 0, hours: 0, level: 'Beginner' },
              };
              // Only update if there are actual changes (especially role)
              if (
                userData.role !== freshUser.role ||
                userData.name !== freshUser.name ||
                userData.email !== freshUser.email ||
                userData.avatar_id !== freshUser.avatar_id ||
                userData.phone !== (freshUser.phone || userData.phone) ||
                userData.primary_role !== freshUser.primary_role ||
                userData.batting_position !== freshUser.batting_position ||
                userData.bowling_type !== freshUser.bowling_type ||
                userData.fielding_position !== freshUser.fielding_position ||
                userData.skill_level !== freshUser.skill_level ||
                !!userData.onboarding_completed !== !!freshUser.onboarding_completed ||
                userData.reliability_score !== freshUser.reliability_score ||
                userData.games_played !== freshUser.games_played
              ) {
                debugLog('User data changed, updating local state');
                setUser(profile);
                await AsyncStorage.setItem('user', JSON.stringify(profile));
              }
            }
          })
          .catch((error) => {
            debugLog('Could not refresh user from DB (using cached):', error.message);
          });
      } else {
        setIsGuest(true);
      }
    } catch (error) {
      console.warn('Error loading user:', error);
      setIsGuest(true);
    } finally {
      setIsLoading(false);
    }
  };

  const continueAsGuest = async () => {
    setIsGuest(true);
    setUser(null);
    setIsLoading(false);
  };

  const signOut = async () => {
    try {
      await getSupabase()?.auth.signOut();
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('isAuthenticated');
      await AsyncStorage.removeItem('authToken');

      // Clear all cached queries
      queryClient.clear();
      
      setUser(null);
      setIsGuest(true);
      debugLog('Sign out successful');
    } catch (error) {
      console.warn('Error signing out:', error);
      throw error;
    }
  };

  const signInWithPhone = async (phoneNumber: string) => {
    setIsAuthenticating(true);
    try {
      await signInWithPhoneNumber(phoneNumber);
      debugLog('OTP sent successfully');
    } catch (error: any) {
      console.warn('Send OTP error:', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const verifyOtp = async (phoneNumber: string, token: string) => {
    setIsAuthenticating(true);
    try {
      const authUser = await verifyPhoneOtp(phoneNumber, token);
      debugLog('OTP verified');

      const userProfile: UserProfile = {
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        phone: phoneNumber,
        role: authUser.role,
        primary_role: authUser.primary_role,
        batting_position: (authUser as any).batting_position,
        bowling_type: (authUser as any).bowling_type,
        fielding_position: (authUser as any).fielding_position,
        skill_level: (authUser as any).skill_level,
        onboarding_completed: !!authUser.onboarding_completed,
        reliability_score: (authUser as any).reliability_score,
        games_played: (authUser as any).games_played,
        stats: authUser.stats,
      };

      setUser(userProfile);
      setIsGuest(false);
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      await AsyncStorage.setItem('isAuthenticated', 'true');

      // Return the auth profile so callers (e.g. /auth) can branch on
      // first-time login vs returning user.
      return {
        profile: {
          id: authUser.id,
          name: authUser.name,
          email: authUser.email,
          role: authUser.role,
          stats: authUser.stats,
          onboarding_completed: !!authUser.onboarding_completed,
          primary_role: authUser.primary_role,
          batting_position: authUser.batting_position,
          bowling_type: authUser.bowling_type,
          fielding_position: authUser.fielding_position,
          skill_level: authUser.skill_level,
          avatar_id: authUser.avatar_id,
          reliability_score: authUser.reliability_score,
          games_played: authUser.games_played,
        },
      };
    } catch (error: any) {
      console.warn('Verify OTP error:', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) {
      debugLog('Cannot update profile: no user');
      return;
    }
    
    try {
      debugLog('Updating profile');
      const updatedUser = { ...user, ...updates };
      
      // Build update payload with all supported fields
      const dbPayload: Record<string, any> = {};
      if (updates.name !== undefined) dbPayload.name = updatedUser.name;
      if (updates.email !== undefined) dbPayload.email = updatedUser.email;
      if (updates.stats !== undefined) dbPayload.stats = updatedUser.stats;
      // Cricket profile fields
      if ((updates as any).batting_position !== undefined) dbPayload.batting_position = (updates as any).batting_position;
      if ((updates as any).bowling_type !== undefined) dbPayload.bowling_type = (updates as any).bowling_type;
      if ((updates as any).fielding_position !== undefined) dbPayload.fielding_position = (updates as any).fielding_position;
      if ((updates as any).primary_role !== undefined) dbPayload.primary_role = (updates as any).primary_role;
      if ((updates as any).skill_level !== undefined) dbPayload.skill_level = (updates as any).skill_level;
      if ((updates as any).onboarding_completed !== undefined) dbPayload.onboarding_completed = (updates as any).onboarding_completed;
      if ((updates as any).avatar_id !== undefined) dbPayload.avatar_id = (updates as any).avatar_id;
      
      await dbUpdateUser(user.id, dbPayload);
      
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      debugLog('Profile updated successfully');
    } catch (error) {
      console.warn('Error updating profile:', error);
      throw error;
    }
  };

  return {
    user,
    isGuest,
    isSignedIn: !isGuest && user !== null,
    isLoading,
    isAuthenticating,
    signInWithPhone,
    verifyOtp,
    signOut,
    continueAsGuest,
    updateProfile,
  };
});
