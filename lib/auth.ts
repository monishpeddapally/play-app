import { create, findByEmail, getSupabase } from '@/backend/db';
import { v4 as uuidv4 } from 'uuid';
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

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  stats: {
    games: number;
    hours: number;
    level: string;
  };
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
    stats: {
      games: 0,
      hours: 0,
      level: 'Beginner',
    },
    created_at: new Date().toISOString(),
  };
  
  const user = await create('users', {
    id: uuidv4(),
    ...userData,
  });
  console.log('User created:', user);
  
  return {
    id: user.id,
    name: user.name,
    email: user.email,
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
    stats: user.stats,
  };
}

export async function signInWithGoogle(): Promise<AuthUser> {
  console.log('Starting Google sign in...');
  
  const supabase = getSupabase();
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
    console.error('Google OAuth error:', error);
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
    console.error('Session error:', sessionError);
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
    console.error('Apple OAuth error:', error);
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
    console.error('Session error:', sessionError);
    throw new Error(sessionError.message);
  }
  
  const supabaseUser = sessionData.user;
  if (!supabaseUser) {
    throw new Error('No user data returned');
  }
  
  return await getOrCreateOAuthUser(supabaseUser);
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
    stats: user.stats || { games: 0, hours: 0, level: 'Beginner' },
  };
}
