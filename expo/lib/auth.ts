import { create, findByEmail, getSupabase, query } from '@/backend/db';
import * as Crypto from 'expo-crypto';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';


WebBrowser.maybeCompleteAuthSession();

async function hashPassword(password: string): Promise<string> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    password
  );
  return hash;
}

export type UserRole = 'end_user' | 'venue_owner' | 'super_admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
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
}

export async function registerUser(name: string, email: string, password: string): Promise<AuthUser> {
  console.log('Registering user:', email);
  
  const existingUser = await findByEmail(email);
  if (existingUser) {
    throw new Error('User already exists');
  }
  
  const hashedPassword = await hashPassword(password);
  
  const userData = {
    name,
    email,
    password: hashedPassword,
    role: 'end_user' as UserRole,
    stats: {
      games: 0,
      hours: 0,
      level: 'Beginner',
    },
    created_at: new Date().toISOString(),
  };
  
  const userId = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    email + Date.now().toString()
  );
  
  const user = await create('users', {
    id: userId,
    ...userData,
  });
  console.log('User created:', user);
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats,
  };
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  console.log('Logging in user:', email);
  
  const user = await findByEmail(email);
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  const hashedPassword = await hashPassword(password);
  if (user.password !== hashedPassword) {
    throw new Error('Invalid email or password');
  }
  
  console.log('Login successful');
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats,
  };
}

export async function signInWithGoogle(): Promise<AuthUser> {
  console.log('Starting Google sign in...');
  
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }
  
  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: 'expo',
    path: 'auth/callback',
  });
  
  console.log('Redirect URL:', redirectUrl);
  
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
  
  console.log('Opening OAuth URL...');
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
  console.log('Starting Apple sign in...');
  
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Database not available');
  }
  
  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: 'expo',
    path: 'auth/callback',
  });
  
  console.log('Redirect URL:', redirectUrl);
  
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
  
  console.log('Opening OAuth URL...');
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
  console.log('Sending OTP to:', phoneNumber);

  // Demo mode for Apple Review - bypass for test phone number
  const DEMO_PHONE = '+15550000001';
  if (phoneNumber === DEMO_PHONE) {
    console.log('Demo mode: Using test credentials for Apple Review');
    // Skip actual OTP sending for demo phone
    return;
  }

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

  console.log('OTP sent successfully');
}

export async function verifyPhoneOtp(phoneNumber: string, token: string): Promise<AuthUser> {
  console.log('Verifying OTP for:', phoneNumber);

  // Demo mode for Apple Review - bypass OTP verification for test phone
  const DEMO_PHONE = '+15550000001';
  const DEMO_OTP = '123456';

  if (phoneNumber === DEMO_PHONE && token === DEMO_OTP) {
    console.log('Demo mode: Accepting test credentials for Apple Review');
    // Return a demo user for Apple reviewers
    const demoUser = {
      id: '00000000-0000-0000-0000-000000000099',
      user_metadata: {
        full_name: 'Apple Reviewer',
      },
      email: '',
    };
    return await getOrCreatePhoneUser(demoUser, phoneNumber);
  }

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
  console.log('Getting or creating OAuth user:', supabaseUser.email);
  
  let user = await findByEmail(supabaseUser.email);
  
  if (!user) {
    console.log('Creating new user from OAuth...');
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
    console.log('OAuth user created:', user);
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
  console.log('Getting or creating phone user:', phoneNumber);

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
    console.log('Creating new user from phone auth...');
    const name = supabaseUser.user_metadata?.full_name ||
                 supabaseUser.user_metadata?.name ||
                 `User ${phoneNumber.slice(-4)}`;

    // IMPORTANT: users.email is NOT NULL and UNIQUE. For phone-only sign-ups
    // we don't have a real email, so synthesise a stable unique placeholder
    // (based on the Supabase auth id) to avoid collisions with other phone users.
    const placeholderEmail = `phone+${supabaseUser.id}@play.local`;
    const email = (supabaseUser.email && supabaseUser.email.length > 0)
      ? supabaseUser.email
      : placeholderEmail;

    const userData: Record<string, any> = {
      id: supabaseUser.id,
      name,
      email,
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
      console.log('Phone user created:', user);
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
    email: user.email || '',
    role: user.role || 'end_user',
    stats: user.stats || { games: 0, hours: 0, level: 'Beginner' },
    onboarding_completed: !!user.onboarding_completed,
    primary_role: user.primary_role,
  };
}
