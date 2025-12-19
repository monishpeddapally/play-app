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
  created_at?: string;
}

export interface TimeSlot {
  id: string;
  venue_id: string;
  date: string;
  time: string;
  available: boolean;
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
  venueName: string;
  sport: string;
  date: string;
  time: string;
  price: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  paymentIntentId?: string;
  paymentStatus?: 'pending' | 'succeeded' | 'failed' | 'refunded';
  refundId?: string;
  refundAmount?: number;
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
