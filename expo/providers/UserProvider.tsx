import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQueryClient } from '@tanstack/react-query';
import { signInWithGoogle, signInWithApple, signInWithPhoneNumber, verifyPhoneOtp } from '@/lib/auth';
import { getUser, updateUser as dbUpdateUser } from '@/backend/db';
import { trpcVanilla as trpc } from '@/lib/trpc';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  avatar_id?: string;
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
      console.log('Loading user from storage...');
      const storedUser = await AsyncStorage.getItem('user');
      const isAuthenticated = await AsyncStorage.getItem('isAuthenticated');
      const existingToken = await AsyncStorage.getItem('authToken');
      
      console.log('Auth state - isAuthenticated:', isAuthenticated, 'hasToken:', !!existingToken);
      
      if (storedUser && isAuthenticated === 'true') {
        let userData: UserProfile;
        try {
          userData = JSON.parse(storedUser);
        } catch (parseError) {
          console.error('Failed to parse stored user, clearing auth state:', parseError);
          await AsyncStorage.removeItem('user');
          await AsyncStorage.removeItem('isAuthenticated');
          await AsyncStorage.removeItem('authToken');
          setIsGuest(true);
          setIsLoading(false);
          return;
        }
        console.log('User loaded from storage:', userData.email, 'Role:', userData.role);
        
        // Use cached data, don't block on DB fetch
        setUser(userData);
        setIsGuest(false);
        
        // Try to refresh from DB in background (non-blocking)
        getUser(userData.id)
          .then(async (freshUser) => {
            if (freshUser) {
              console.log('Refreshed user from DB, role:', freshUser.role);
              const profile: UserProfile = {
                id: freshUser.id,
                name: freshUser.name,
                email: freshUser.email,
                phone: freshUser.phone || userData.phone,
                role: freshUser.role,
                avatar_id: freshUser.avatar_id,
                stats: freshUser.stats || { games: 0, hours: 0, level: 'Beginner' },
              };
              // Only update if there are actual changes (especially role)
              if (userData.role !== freshUser.role || userData.name !== freshUser.name || userData.email !== freshUser.email || userData.avatar_id !== freshUser.avatar_id || userData.phone !== (freshUser.phone || userData.phone)) {
                console.log('User data changed, updating local state. Old role:', userData.role, 'New role:', freshUser.role);
                setUser(profile);
                await AsyncStorage.setItem('user', JSON.stringify(profile));
              }
              
              // Check if we need to regenerate auth token
              const currentToken = await AsyncStorage.getItem('authToken');
              if (!currentToken) {
                console.log('No auth token found, attempting to get fresh token via /me endpoint...');
                try {
                  const meResult = await trpc.auth.me.query();
                  if (meResult.token) {
                    await AsyncStorage.setItem('authToken', meResult.token);
                    console.log('Auth token regenerated successfully');
                  }
                } catch (tokenError) {
                  console.log('Could not regenerate token (user may need to re-login):', tokenError);
                }
              }
            }
          })
          .catch((error) => {
            console.log('Could not refresh user from DB (using cached):', error.message);
          });
      } else {
        console.log('No stored user found');
        setIsGuest(true);
      }
    } catch (error) {
      console.error('Error loading user:', error);
      setIsGuest(true);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      console.log('Signing in with email:', email);
      const result = await trpc.auth.login.mutate({ email, password });
      console.log('Sign in successful, user ID:', result.user.id, 'Role:', result.user.role);
      
      // Store token FIRST before setting user state
      await AsyncStorage.setItem('authToken', result.token);
      await AsyncStorage.setItem('isAuthenticated', 'true');
      
      const userProfile: UserProfile = {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        stats: result.user.stats,
      };
      
      console.log('Setting user profile with role:', userProfile.role);
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      
      // Invalidate all queries to ensure fresh data with new auth
      await queryClient.invalidateQueries();
      
      setUser(userProfile);
      setIsGuest(false);
      console.log('Sign in complete, user state updated');
    } catch (error: any) {
      console.error('Sign in error:', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    console.log('Starting sign up for:', email);
    setIsAuthenticating(true);
    
    try {
      console.log('Creating user account...');
      const result = await trpc.auth.register.mutate({ name, email, password });
      console.log('User account created with ID:', result.user.id);
      
      // Store token FIRST before setting user state
      await AsyncStorage.setItem('authToken', result.token);
      await AsyncStorage.setItem('isAuthenticated', 'true');
      
      const userProfile: UserProfile = {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        stats: result.user.stats,
      };
      
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      
      // Invalidate all queries to ensure fresh data with new auth
      await queryClient.invalidateQueries();
      
      setUser(userProfile);
      setIsGuest(false);
      console.log('User profile saved successfully!');
    } catch (error: any) {
      console.error('Sign up error:', error.message);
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
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('isAuthenticated');
      await AsyncStorage.removeItem('authToken');
      
      // Clear all cached queries
      queryClient.clear();
      
      setUser(null);
      setIsGuest(true);
      console.log('Sign out successful');
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const signInWithOAuth = async (provider: 'google' | 'apple') => {
    setIsAuthenticating(true);
    try {
      console.log(`Signing in with ${provider}...`);
      const authUser = provider === 'google' 
        ? await signInWithGoogle() 
        : await signInWithApple();
      
      console.log('OAuth sign in successful, user ID:', authUser.id);
      
      // Generate a JWT token for OAuth users via backend
      const tokenResult = await trpc.auth.login.mutate({ 
        email: authUser.email, 
        password: '' // OAuth users use empty password
      }).catch(() => null);
      
      const userProfile: UserProfile = {
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        role: authUser.role,
        stats: authUser.stats,
      };
      
      setUser(userProfile);
      setIsGuest(false);
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      await AsyncStorage.setItem('isAuthenticated', 'true');
      if (tokenResult?.token) {
        await AsyncStorage.setItem('authToken', tokenResult.token);
      }
    } catch (error: any) {
      console.error(`${provider} sign in error:`, error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const signInWithPhone = async (phoneNumber: string) => {
    setIsAuthenticating(true);
    try {
      console.log('Sending OTP to:', phoneNumber);
      await signInWithPhoneNumber(phoneNumber);
      console.log('OTP sent successfully');
    } catch (error: any) {
      console.error('Send OTP error:', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const verifyOtp = async (phoneNumber: string, token: string) => {
    setIsAuthenticating(true);
    try {
      console.log('Verifying OTP...');
      const authUser = await verifyPhoneOtp(phoneNumber, token);
      console.log('OTP verified, user ID:', authUser.id);
      
      const userProfile: UserProfile = {
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        phone: phoneNumber,
        role: authUser.role,
        stats: authUser.stats,
      };
      
      setUser(userProfile);
      setIsGuest(false);
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      await AsyncStorage.setItem('isAuthenticated', 'true');
    } catch (error: any) {
      console.error('Verify OTP error:', error.message);
      throw error;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) {
      console.log('Cannot update profile: no user');
      return;
    }
    
    try {
      console.log('Updating profile:', updates);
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
    signInWithOAuth,
    signInWithPhone,
    verifyOtp,
    signOut,
    continueAsGuest,
    updateProfile,
  };
});
