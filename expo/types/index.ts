export interface Venue {
  id: string;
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
  availableSlots?: TimeSlot[];
  phone?: string;
  created_at?: string;
}

export interface TimeSlot {
  id: string;
  venue_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
  sport?: string;
  created_at?: string;
}

export interface Activity {
  id: string;
  sport: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  playersNeeded: number;
  currentPlayers: number;
  organizer: string;
  level: string;
  price: number;
}

export interface Game {
  id: string;
  creator_id: string;
  venue_id: string;
  venue_name?: string;
  venue_location?: string;
  venue_image?: string;
  sport: string;
  date: string;
  start_time: string;
  end_time: string;
  max_players: number;
  current_players: number;
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  price_per_player: number | null;
  status: 'open' | 'full' | 'cancelled' | 'completed';
  description: string | null;
  creator_name?: string;
  created_at?: string;
}

export interface GameParticipant {
  id: string;
  game_id: string;
  user_id: string;
  user_name?: string;
  joined_at: string;
  status: 'joined' | 'cancelled';
}

export interface GameFilter {
  venueId?: string;
  sport?: string;
  date?: string;
  skillLevel?: string;
  status?: string;
}

export interface Booking {
  id: string;
  userId: string;
  venueId?: string;
  venueName: string;
  sport: string;
  date: string;
  time: string;
  slots?: BookingSlot[];
  totalSlots?: number;
  price: number;
  originalPrice?: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  paymentIntentId?: string;
  paymentStatus?: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'partially_refunded';
  refundId?: string;
  refundAmount?: number;
}

export interface BookingSlot {
  slotId: string;
  time: string;
  removed?: boolean;
}

export interface PaymentMethod {
  id: string;
  type: string;
  card: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
  } | null;
}

export interface StripeCustomer {
  customerId: string;
  email: string;
  name?: string;
}

// ============ FRIENDS ============

export type FriendshipStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  // Joined user data
  requester?: UserProfile;
  addressee?: UserProfile;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role?: string;
  bio?: string;
  total_karma?: number;
  stats?: {
    games: number;
    hours: number;
    level: string;
  };
  created_at?: string;
}

export interface FriendRequest {
  id: string;
  user: UserProfile;
  status: FriendshipStatus;
  created_at: string;
}

// ============ KARMA ============

export type KarmaActionType =
  | 'BOOKING_COMPLETED'
  | 'GAME_JOINED'
  | 'GAME_CREATED'
  | 'GAME_COMPLETED'
  | 'FRIEND_INVITED'
  | 'FRIEND_ACCEPTED'
  | 'FEED_POST_CREATED'
  | 'FIRST_BOOKING'
  | 'FIRST_GAME';

export interface KarmaPoint {
  id: string;
  user_id: string;
  points: number;
  action: KarmaActionType;
  reference_id?: string;
  reference_type?: string;
  created_at: string;
}

export interface KarmaSummary {
  user_id: string;
  total_points: number;
  current_badge: string;
  games_played: number;
  games_hosted: number;
  bookings_made: number;
  friends_invited: number;
  updated_at: string;
}
