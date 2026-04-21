import { create, findByEmail, getSupabase, query } from '@/backend/db';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { generateCricketUsername } from '@/lib/cricketUsername';

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

function debugLog(...args: unknown[]) {
  if (isDev) {
    console.log(...args);
  }
}

WebBrowser.maybeCompleteAuthSession();

export type UserRole = 'end_user' | 'venue_owner' | 'super_admin';

export interface AuthUser {
  id: string;
  name: string;
  email?: string | null;
  role: UserRole;
  stats: {
    games: number;
    hours: number;
    level: string;
  };
  // Present for phone-OTP flow; used by the auth screen to decide whether
  // a verified user still needs to go through the 2-field onboarding.
  onboarding_completed?: boolean;
  primary_role?: string;
  batting_position?: string;
  bowling_type?: string;
  fielding_position?: string;
  skill_level?: string;
  avatar_id?: string;
  reliability_score?: number;
  games_played?: number;
}

export async function signInWithGoogle(): Promise<AuthUser> {
  debugLog('Starting Google sign in...');
  
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }
  
  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: 'expo',
    path: 'auth/callback',
  });
  
  debugLog('Redirect URL:', redirectUrl);
  
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectUrl,
      skipBrowserRedirect: true,
    },
  });
  
  if (error) {
    console.warn('Google OAuth error:', error);
    throw new Error(error.message);
  }
  
  if (!data.url) {
    throw new Error('No OAuth URL returned');
  }
  
  debugLog('Opening OAuth URL...');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
  
  if (result.type !== 'success') {
    throw new Error('Authentication cancelled');
  }
  
  const url = new URL(result.url);
  const params = new URLSearchParams(url.hash.substring(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  
  if (!accessToken) {
    throw new Error('No access token returned');
  }
  
  const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken || '',
  });
  
  if (sessionError) {
    console.warn('Session error:', sessionError);
    throw new Error(sessionError.message);
  }
  
  const supabaseUser = sessionData.user;
  if (!supabaseUser) {
    throw new Error('No user data returned');
  }
  
  return await getOrCreateOAuthUser(supabaseUser);
}

export async function signInWithApple(): Promise<AuthUser> {
  debugLog('Starting Apple sign in...');
  
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }
  
  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: 'expo',
    path: 'auth/callback',
  });
  
  debugLog('Redirect URL:', redirectUrl);
  
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'apple',
    options: {
      redirectTo: redirectUrl,
      skipBrowserRedirect: true,
    },
  });
  
  if (error) {
    console.warn('Apple OAuth error:', error);
    throw new Error(error.message);
  }
  
  if (!data.url) {
    throw new Error('No OAuth URL returned');
  }
  
  debugLog('Opening OAuth URL...');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
  
  if (result.type !== 'success') {
    throw new Error('Authentication cancelled');
  }
  
  const url = new URL(result.url);
  const params = new URLSearchParams(url.hash.substring(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  
  if (!accessToken) {
    throw new Error('No access token returned');
  }
  
  const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken || '',
  });
  
  if (sessionError) {
    console.warn('Session error:', sessionError);
    throw new Error(sessionError.message);
  }
  
  const supabaseUser = sessionData.user;
  if (!supabaseUser) {
    throw new Error('No user data returned');
  }
  
  return await getOrCreateOAuthUser(supabaseUser);
}

export async function signInWithPhoneNumber(phoneNumber: string): Promise<void> {
  debugLog('Sending OTP');

  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }

  const { error } = await supabase.auth.signInWithOtp({
    phone: phoneNumber,
  });

  if (error) {
    console.warn('OTP send error:', error);
    throw new Error(error.message);
  }

  debugLog('OTP sent successfully');
}

export async function verifyPhoneOtp(phoneNumber: string, token: string): Promise<AuthUser> {
  debugLog('Verifying OTP');

  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }

  const { data, error } = await supabase.auth.verifyOtp({
    phone: phoneNumber,
    token,
    type: 'sms',
  });

  if (error) {
    console.warn('OTP verification error:', error);
    // Map raw Supabase messages to user-friendly text
    const msg = error.message?.toLowerCase() || '';
    if (msg.includes('expired') || msg.includes('invalid')) {
      throw new Error('Incorrect or expired code. Please try again or request a new one.');
    }
    throw new Error(error.message);
  }

  const supabaseUser = data.user;
  if (!supabaseUser) {
    throw new Error('No user data returned');
  }

  return await getOrCreatePhoneUser(supabaseUser, phoneNumber);
}

async function getOrCreateOAuthUser(supabaseUser: any): Promise<AuthUser> {
  debugLog('Getting or creating OAuth user');
  
  let user = await findByEmail(supabaseUser.email);
  
  if (!user) {
    debugLog('Creating new user from OAuth...');
    const name = supabaseUser.user_metadata?.full_name || 
                 supabaseUser.user_metadata?.name || 
                 supabaseUser.email?.split('@')[0] || 
                 'User';
    
    const userData = {
      id: supabaseUser.id,
      name,
      email: supabaseUser.email,
      password: '',
      role: 'end_user' as UserRole,
      stats: {
        games: 0,
        hours: 0,
        level: 'Beginner',
      },
      oauth_provider: supabaseUser.app_metadata?.provider || 'oauth',
      created_at: new Date().toISOString(),
    };
    
    user = await create('users', userData);
    debugLog('OAuth user created');
  }
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats || { games: 0, hours: 0, level: 'Beginner' },
  };
}

async function getOrCreatePhoneUser(supabaseUser: any, phoneNumber: string): Promise<AuthUser> {
  debugLog('Getting or creating phone user');

  // Prefer lookup by Supabase auth id (stable per phone), then fall back to phone.
  // This handles cases where a prior row was created with a different id.
  let user: any = null;
  if (supabaseUser?.id) {
    const byId = await query('users', [
      { field: 'id', operator: '=', value: supabaseUser.id },
    ]);
    if (byId.length > 0) user = byId[0];
  }
  if (!user) {
    const byPhone = await query('users', [
      { field: 'phone', operator: '=', value: phoneNumber },
    ]);
    if (byPhone.length > 0) user = byPhone[0];
  }

  if (!user) {
    debugLog('Creating new user from phone auth...');
    // Reddit-style cricket username (no spaces, unique-ish, seeded by the
    // Supabase auth id so a user gets the same handle if the row is ever
    // recreated). Real names are collected in the onboarding step.
    const name = supabaseUser.user_metadata?.full_name ||
                 supabaseUser.user_metadata?.name ||
                 generateCricketUsername({ seed: supabaseUser.id });

    // Play is phone-only — we never ask users for an email. The email column
    // is nullable and only populated for OAuth flows that surface a real one.
    const userData: Record<string, any> = {
      id: supabaseUser.id,
      name,
      email: null,
      phone: phoneNumber,
      password: '',
      role: 'end_user' as UserRole,
      stats: {
        games: 0,
        hours: 0,
        level: 'Beginner',
      },
      oauth_provider: 'phone',
      created_at: new Date().toISOString(),
    };

    try {
      user = await create('users', userData);
      debugLog('Phone user created');
    } catch (e: any) {
      // Defensive: if another row already claims this id/phone (e.g. from a
      // previous incomplete sign-up), fetch and reuse instead of erroring out.
      console.warn('Phone user create failed, attempting recovery:', e?.message || e);
      const recover = await query('users', [
        { field: 'id', operator: '=', value: supabaseUser.id },
      ]);
      if (recover.length > 0) {
        user = recover[0];
      } else {
        const recoverByPhone = await query('users', [
          { field: 'phone', operator: '=', value: phoneNumber },
        ]);
        if (recoverByPhone.length > 0) {
          user = recoverByPhone[0];
        } else {
          throw e;
        }
      }
    }
  }
  
  return {
    id: user.id,
    name: user.name,
    email: user.email ?? null,
    role: user.role || 'end_user',
    stats: user.stats || { games: 0, hours: 0, level: 'Beginner' },
    onboarding_completed: !!user.onboarding_completed,
    primary_role: user.primary_role,
    batting_position: user.batting_position,
    bowling_type: user.bowling_type,
    fielding_position: user.fielding_position,
    skill_level: user.skill_level,
    avatar_id: user.avatar_id,
    reliability_score: user.reliability_score,
    games_played: user.games_played,
  };
}
