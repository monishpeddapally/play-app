import { getSupabase } from '@/backend/db';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Use the same Supabase client instance as backend/db to share auth session.
// Falls back to creating a fresh client if getSupabase() returns null.
function getSharedClient(): SupabaseClient {
  const shared = getSupabase();
  if (shared) return shared;

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials missing');
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = getSharedClient();
