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
      console.log('- users: id (uuid), name (text), phone (text), email (text, nullable, OAuth only), stats (jsonb), oauth_provider (text), created_at (timestamp)');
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
  sport?: string;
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

// ============ GAMES ============

export async function createGameRecord(gameData: {
  creator_id: string;
  venue_id: string;
  sport: string;
  date: string;
  start_time: string;
  end_time: string;
  max_players: number;
  skill_level: string;
  price_per_player?: number | null;
  description?: string | null;
}): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  console.log('Creating game:', gameData);

  const { data, error } = await client
    .from('games')
    .insert({
      ...gameData,
      current_players: 1,
      status: 'open',
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Create game error:', error);
    throw new Error(`Failed to create game: ${error.message}`);
  }

  return data;
}

export async function getGameRecord(gameId: string): Promise<any> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('games')
    .select('*')
    .eq('id', gameId)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Get game error:', error);
    throw new Error(`Database error: ${error.message}`);
  }

  return data;
}

export async function getGamesFiltered(filters?: {
  venue_id?: string;
  sport?: string;
  date?: string;
  skill_level?: string;
  status?: string;
}): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  let queryBuilder = client.from('games').select('*');

  if (filters?.venue_id) queryBuilder = queryBuilder.eq('venue_id', filters.venue_id);
  if (filters?.sport) queryBuilder = queryBuilder.eq('sport', filters.sport);
  if (filters?.date) queryBuilder = queryBuilder.eq('date', filters.date);
  if (filters?.skill_level) queryBuilder = queryBuilder.eq('skill_level', filters.skill_level);
  if (filters?.status) {
    queryBuilder = queryBuilder.eq('status', filters.status);
  } else {
    queryBuilder = queryBuilder.in('status', ['open', 'full']);
  }

  queryBuilder = queryBuilder.order('date', { ascending: true }).order('start_time', { ascending: true });

  const { data, error } = await queryBuilder;

  if (error) {
    console.error('Get games error:', error);
    throw new Error(`Failed to get games: ${error.message}`);
  }

  return data || [];
}

export async function updateGameRecord(gameId: string, gameData: Record<string, any>): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { data, error } = await client
    .from('games')
    .update(gameData)
    .eq('id', gameId)
    .select()
    .single();

  if (error) {
    console.error('Update game error:', error);
    throw new Error(`Failed to update game: ${error.message}`);
  }

  return data;
}

export async function getUserCreatedGames(userId: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('games')
    .select('*')
    .eq('creator_id', userId)
    .order('date', { ascending: true });

  if (error) {
    console.error('Get user created games error:', error);
    throw new Error(`Failed to get user games: ${error.message}`);
  }

  return data || [];
}

// ============ GAME PARTICIPANTS ============

export async function addGameParticipant(gameId: string, userId: string): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { data, error } = await client
    .from('game_participants')
    .insert({
      game_id: gameId,
      user_id: userId,
      joined_at: new Date().toISOString(),
      status: 'joined',
    })
    .select()
    .single();

  if (error) {
    console.error('Add game participant error:', error);
    throw new Error(`Failed to join game: ${error.message}`);
  }

  return data;
}

export async function removeGameParticipant(gameId: string, userId: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { error } = await client
    .from('game_participants')
    .delete()
    .eq('game_id', gameId)
    .eq('user_id', userId);

  if (error) {
    console.error('Remove game participant error:', error);
    throw new Error(`Failed to leave game: ${error.message}`);
  }
}

export async function getGameParticipants(gameId: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('game_participants')
    .select('*')
    .eq('game_id', gameId)
    .eq('status', 'joined')
    .order('joined_at', { ascending: true });

  if (error) {
    console.error('Get game participants error:', error);
    throw new Error(`Failed to get participants: ${error.message}`);
  }

  return data || [];
}

export async function getUserJoinedGameIds(userId: string): Promise<string[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('game_participants')
    .select('game_id')
    .eq('user_id', userId)
    .eq('status', 'joined');

  if (error) {
    console.error('Get user joined games error:', error);
    throw new Error(`Failed to get joined games: ${error.message}`);
  }

  return (data || []).map((d: any) => d.game_id);
}

// ============ FRIENDSHIPS ============

export async function createFriendship(requesterId: string, addresseeId: string): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { data, error } = await client
    .from('friendships')
    .insert({
      requester_id: requesterId,
      addressee_id: addresseeId,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Create friendship error:', error);
    throw new Error(`Failed to send friend request: ${error.message}`);
  }

  return data;
}

export async function updateFriendship(friendshipId: string, status: string): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { data, error } = await client
    .from('friendships')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', friendshipId)
    .select()
    .single();

  if (error) {
    console.error('Update friendship error:', error);
    throw new Error(`Failed to update friendship: ${error.message}`);
  }

  return data;
}

export async function deleteFriendship(friendshipId: string): Promise<void> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  const { error } = await client
    .from('friendships')
    .delete()
    .eq('id', friendshipId);

  if (error) {
    console.error('Delete friendship error:', error);
    throw new Error(`Failed to remove friend: ${error.message}`);
  }
}

export async function getFriendship(requesterId: string, addresseeId: string): Promise<any> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('friendships')
    .select('*')
    .or(`and(requester_id.eq.${requesterId},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${requesterId})`)
    .maybeSingle();

  if (error) {
    console.error('Get friendship error:', error);
    throw new Error(`Database error: ${error.message}`);
  }

  return data;
}

export async function getFriendshipById(friendshipId: string): Promise<any> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('friendships')
    .select('*')
    .eq('id', friendshipId)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Get friendship error:', error);
    throw new Error(`Database error: ${error.message}`);
  }

  return data;
}

export async function getUserFriends(userId: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('friendships')
    .select('*, requester:users!friendships_requester_id_fkey(id, name, email, stats, total_karma), addressee:users!friendships_addressee_id_fkey(id, name, email, stats, total_karma)')
    .eq('status', 'accepted')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

  if (error) {
    console.error('Get user friends error:', error);
    throw new Error(`Failed to get friends: ${error.message}`);
  }

  return data || [];
}

export async function getFriendRequests(userId: string, type: 'incoming' | 'outgoing'): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  let queryBuilder = client
    .from('friendships')
    .select('*, requester:users!friendships_requester_id_fkey(id, name, email, stats, total_karma), addressee:users!friendships_addressee_id_fkey(id, name, email, stats, total_karma)')
    .eq('status', 'pending');

  if (type === 'incoming') {
    queryBuilder = queryBuilder.eq('addressee_id', userId);
  } else {
    queryBuilder = queryBuilder.eq('requester_id', userId);
  }

  const { data, error } = await queryBuilder.order('created_at', { ascending: false });

  if (error) {
    console.error('Get friend requests error:', error);
    throw new Error(`Failed to get friend requests: ${error.message}`);
  }

  return data || [];
}

export async function searchUsers(query: string, excludeUserId: string): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  // Phone-only app: search by name only (no public email to match against).
  const { data, error } = await client
    .from('users')
    .select('id, name, stats, total_karma')
    .neq('id', excludeUserId)
    .ilike('name', `%${query}%`)
    .limit(20);

  if (error) {
    console.error('Search users error:', error);
    throw new Error(`Failed to search users: ${error.message}`);
  }

  return data || [];
}

// ============ KARMA ============

export async function addKarmaPoints(userId: string, points: number, action: string, referenceId?: string, referenceType?: string): Promise<any> {
  const client = getSupabase();
  if (!client) throw new Error('Database not available');

  // Insert karma point record
  const { data, error } = await client
    .from('karma_points')
    .insert({
      user_id: userId,
      points,
      action,
      reference_id: referenceId || null,
      reference_type: referenceType || null,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Add karma points error:', error);
    throw new Error(`Failed to add karma points: ${error.message}`);
  }

  // Upsert karma summary
  await upsertKarmaSummary(userId, points, action);

  // Update user total_karma
  const { error: updateError } = await client.rpc('increment_user_karma', {
    uid: userId,
    amount: points,
  });

  // If the RPC doesn't exist, fall back to manual update
  if (updateError) {
    const { data: userData } = await client
      .from('users')
      .select('total_karma')
      .eq('id', userId)
      .single();

    await client
      .from('users')
      .update({ total_karma: (userData?.total_karma || 0) + points })
      .eq('id', userId);
  }

  return data;
}

export async function upsertKarmaSummary(userId: string, points: number, action: string): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  // Get current summary
  const { data: existing } = await client
    .from('karma_summary')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const currentTotal = (existing?.total_points || 0) + points;

  // Determine badge
  let badge = 'rookie';
  if (currentTotal >= 5000) badge = 'mvp';
  else if (currentTotal >= 1500) badge = 'legend';
  else if (currentTotal >= 500) badge = 'champion';
  else if (currentTotal >= 200) badge = 'player';

  const updates: Record<string, any> = {
    total_points: currentTotal,
    current_badge: badge,
    updated_at: new Date().toISOString(),
  };

  // Increment relevant counter
  if (action === 'GAME_JOINED' || action === 'GAME_COMPLETED') {
    updates.games_played = (existing?.games_played || 0) + 1;
  }
  if (action === 'GAME_CREATED') {
    updates.games_hosted = (existing?.games_hosted || 0) + 1;
  }
  if (action === 'BOOKING_COMPLETED' || action === 'FIRST_BOOKING') {
    updates.bookings_made = (existing?.bookings_made || 0) + 1;
  }
  if (action === 'FRIEND_INVITED') {
    updates.friends_invited = (existing?.friends_invited || 0) + 1;
  }

  if (existing) {
    await client
      .from('karma_summary')
      .update(updates)
      .eq('user_id', userId);
  } else {
    await client
      .from('karma_summary')
      .insert({ user_id: userId, ...updates });
  }
}

export async function getKarmaSummary(userId: string): Promise<any> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('karma_summary')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Get karma summary error:', error);
    return null;
  }

  return data;
}

export async function getKarmaHistory(userId: string, limit: number = 20): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('karma_points')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Get karma history error:', error);
    return [];
  }

  return data || [];
}

export async function getKarmaLeaderboard(limit: number = 20): Promise<any[]> {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('karma_summary')
    .select('*, user:users!karma_summary_user_id_fkey(id, name, email)')
    .order('total_points', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Get karma leaderboard error:', error);
    return [];
  }

  return data || [];
}
