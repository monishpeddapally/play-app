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
