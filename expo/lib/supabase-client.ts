import { getSupabase } from '@/backend/db';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const missingSupabaseProxy = new Proxy({} as SupabaseClient, {
  get() {
    throw new Error(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in expo/.env or your shell before starting Expo.'
    );
  },
});

// Use the same Supabase client instance as backend/db to share auth session.
// Falls back to creating a fresh client if getSupabase() returns null.
function getSharedClient(): SupabaseClient {
  const shared = getSupabase();
  if (shared) return shared;

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials missing');
    return missingSupabaseProxy;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

// Proxy defers client resolution to first use, so the db.ts singleton is
// always initialized before we hand out a reference.
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSharedClient() as any)[prop];
  },
});
