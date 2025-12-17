import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (supabase) return supabase;

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase configuration missing. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }

  supabase = createClient(supabaseUrl, supabaseAnonKey);
  console.log('Supabase client initialized');
  
  return supabase;
}

export async function initializeDB() {
  try {
    console.log('Initializing Supabase connection...');
    const client = getSupabase();
    
    const { error } = await client.from('users').select('id').limit(1);
    
    if (error && error.code === '42P01') {
      console.log('Users table does not exist. Please create it in Supabase dashboard.');
      console.log('Required tables:');
      console.log('- users: id (uuid), name (text), email (text), phone (text), password (text), stats (jsonb), oauth_provider (text), created_at (timestamp)');
      console.log('- bookings: id (uuid), user_id (uuid), venue_id (text), activity (text), date (text), time (text), players (int), status (text), created_at (timestamp)');
    } else if (error) {
      console.warn('Database check warning:', error.message);
    } else {
      console.log('Database connection successful');
    }
    
    return true;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

export async function create<T = any>(table: string, data: Record<string, any>): Promise<T> {
  const client = getSupabase();
  
  console.log(`Creating record in ${table}:`, JSON.stringify(data).substring(0, 200));
  
  const { data: result, error } = await client
    .from(table)
    .insert(data)
    .select()
    .single();
  
  if (error) {
    console.error('Create error:', error);
    throw new Error(`Failed to create record: ${error.message}`);
  }
  
  console.log('Record created:', result);
  return result as T;
}

export async function findByEmail(email: string): Promise<any> {
  const client = getSupabase();
  
  console.log('Finding user by email:', email);
  
  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('email', email)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Find by email error:', error);
    throw new Error(`Database error: ${error.message}`);
  }
  
  return data;
}

export async function updateUser(userId: string, data: Record<string, any>): Promise<any> {
  const client = getSupabase();
  
  console.log('Updating user:', userId, data);
  
  const { data: result, error } = await client
    .from('users')
    .update(data)
    .eq('id', userId)
    .select()
    .single();
  
  if (error) {
    console.error('Update error:', error);
    throw new Error(`Failed to update user: ${error.message}`);
  }
  
  return result;
}

export async function getUser(userId: string): Promise<any> {
  const client = getSupabase();
  
  console.log('Getting user:', userId);
  
  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Get user error:', error);
    throw new Error(`Database error: ${error.message}`);
  }
  
  return data;
}

export async function createBooking(bookingData: {
  user_id: string;
  venue_id: string;
  activity: string;
  date: string;
  time: string;
  players: number;
  status: string;
}): Promise<any> {
  const client = getSupabase();
  
  console.log('Creating booking:', bookingData);
  
  const { data, error } = await client
    .from('bookings')
    .insert({
      ...bookingData,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  
  if (error) {
    console.error('Create booking error:', error);
    throw new Error(`Failed to create booking: ${error.message}`);
  }
  
  return data;
}

export async function getUserBookings(userId: string): Promise<any[]> {
  const client = getSupabase();
  
  console.log('Getting bookings for user:', userId);
  
  const { data, error } = await client
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Get bookings error:', error);
    throw new Error(`Failed to get bookings: ${error.message}`);
  }
  
  return data || [];
}

export async function query(
  table: string, 
  filters: { field: string; operator: string; value: any }[]
): Promise<any[]> {
  const client = getSupabase();
  
  console.log(`Querying ${table} with filters:`, filters);
  
  let queryBuilder = client.from(table).select('*');
  
  for (const filter of filters) {
    if (filter.operator === '=') {
      queryBuilder = queryBuilder.eq(filter.field, filter.value);
    } else if (filter.operator === '>') {
      queryBuilder = queryBuilder.gt(filter.field, filter.value);
    } else if (filter.operator === '<') {
      queryBuilder = queryBuilder.lt(filter.field, filter.value);
    } else if (filter.operator === '>=') {
      queryBuilder = queryBuilder.gte(filter.field, filter.value);
    } else if (filter.operator === '<=') {
      queryBuilder = queryBuilder.lte(filter.field, filter.value);
    }
  }
  
  const { data, error } = await queryBuilder;
  
  if (error) {
    console.error('Query error:', error);
    throw new Error(`Failed to query ${table}: ${error.message}`);
  }
  
  return data || [];
}
