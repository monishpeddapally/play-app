import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (supabase) return supabase;

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase configuration missing. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY');
    return null;
  }

  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log('Supabase client initialized');
    return supabase;
  } catch (error) {
    console.error('Failed to create Supabase client:', error);
    return null;
  }
}

export async function initializeDB() {
  try {
    console.log('Initializing Supabase connection...');
    const client = getSupabase();
    
    if (!client) {
      console.warn('Supabase client not available, skipping database initialization');
      return false;
    }
    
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
    return false;
  }
}

export async function create<T = any>(table: string, data: Record<string, any>): Promise<T> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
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
  if (!client) throw new Error('Database not available');
  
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
  if (!client) throw new Error('Database not available');
  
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
  if (!client) return null;
  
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
  if (!client) throw new Error('Database not available');
  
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
  if (!client) return [];
  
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
  if (!client) return [];
  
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

export async function createVenue(venueData: {
  owner_id: string;
  name: string;
  sport: string;
  location: string;
  distance: string;
  price: number;
  rating: number;
  image: string;
  images: string[];
  amenities: string[];
}): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
  console.log('Creating venue:', venueData);
  
  const { data, error } = await client
    .from('venues')
    .insert({
      ...venueData,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  
  if (error) {
    console.error('Create venue error:', error);
    throw new Error(`Failed to create venue: ${error.message}`);
  }
  
  return data;
}

export async function updateVenue(venueId: string, venueData: Partial<{
  name: string;
  sport: string;
  location: string;
  distance: string;
  price: number;
  rating: number;
  image: string;
  images: string[];
  amenities: string[];
}>): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
  console.log('Updating venue:', venueId, venueData);
  
  const { data, error } = await client
    .from('venues')
    .update(venueData)
    .eq('id', venueId)
    .select()
    .single();
  
  if (error) {
    console.error('Update venue error:', error);
    throw new Error(`Failed to update venue: ${error.message}`);
  }
  
  return data;
}

export async function getVenue(venueId: string): Promise<any> {
  const client = getSupabase();
  if (!client) return null;
  
  console.log('Getting venue:', venueId);
  
  const { data, error } = await client
    .from('venues')
    .select('*')
    .eq('id', venueId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Get venue error:', error);
    throw new Error(`Database error: ${error.message}`);
  }
  
  return data;
}

export async function getVenuesByOwner(ownerId: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];
  
  console.log('Getting venues for owner:', ownerId);
  
  const { data, error } = await client
    .from('venues')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Get venues error:', error);
    throw new Error(`Failed to get venues: ${error.message}`);
  }
  
  return data || [];
}

export async function getAllVenues(): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];
  
  console.log('Getting all venues');
  
  const { data, error } = await client
    .from('venues')
    .select('*')
    .order('rating', { ascending: false });
  
  if (error) {
    console.error('Get all venues error:', error);
    throw new Error(`Failed to get venues: ${error.message}`);
  }
  
  return data || [];
}

export async function createSlot(slotData: {
  venue_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  console.log('Creating slot:', slotData);

  const { data, error } = await client
    .from('venue_slots')
    .insert({
      ...slotData,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Create slot error:', error);
    throw new Error(`Failed to create slot: ${error.message}`);
  }

  return data;
}

export async function updateSlot(slotId: string, slotData: Partial<{
  start_time: string;
  end_time: string;
  is_available: boolean;
}>): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
  console.log('Updating slot:', slotId, slotData);
  
  const { data, error } = await client
    .from('venue_slots')
    .update(slotData)
    .eq('id', slotId)
    .select()
    .single();
  
  if (error) {
    console.error('Update slot error:', error);
    throw new Error(`Failed to update slot: ${error.message}`);
  }
  
  return data;
}

export async function deleteSlot(slotId: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
  console.log('Deleting slot:', slotId);
  
  const { error } = await client
    .from('venue_slots')
    .delete()
    .eq('id', slotId);
  
  if (error) {
    console.error('Delete slot error:', error);
    throw new Error(`Failed to delete slot: ${error.message}`);
  }
}

export async function getSlotsByVenue(venueId: string, date: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];
  
  console.log('Getting slots for venue:', venueId, 'date:', date);
  
  const { data, error } = await client
    .from('venue_slots')
    .select('*')
    .eq('venue_id', venueId)
    .eq('date', date)
    .order('start_time', { ascending: true });
  
  if (error) {
    console.error('Get slots error:', error);
    throw new Error(`Failed to get slots: ${error.message}`);
  }
  
  return data || [];
}

export async function bulkCreateSlots(slots: {
  venue_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}[]): Promise<any[]> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');
  
  console.log('Bulk creating slots:', slots.length);
  
  const slotsWithTimestamp = slots.map(slot => ({
    ...slot,
    created_at: new Date().toISOString(),
  }));
  
  const { data, error } = await client
    .from('venue_slots')
    .insert(slotsWithTimestamp)
    .select();
  
  if (error) {
    console.error('Bulk create slots error:', error);
    throw new Error(`Failed to bulk create slots: ${error.message}`);
  }
  
  return data || [];
}
