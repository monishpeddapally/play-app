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
