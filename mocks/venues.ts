import { Venue } from '@/types';

export const venues: Venue[] = [
  {
    id: '1',
    name: 'Seattle Badminton Club',
    sport: 'Badminton',
    location: 'Kirkland, WA',
    distance: '0 mi',
    price: 25,
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800',
    images: [
      'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800',
      'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=800',
      'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=800',
      'https://images.unsplash.com/photo-1519766304817-4f37bda74a26?w=800',
    ],
    amenities: ['Parking', 'Changing Room', 'Equipment Rental', 'Coaching', 'Pro Shop', 'Water'],
    availableSlots: [
      { id: '1', time: '6:00 AM', available: true },
      { id: '2', time: '7:00 AM', available: true },
      { id: '3', time: '8:00 AM', available: true },
      { id: '4', time: '9:00 AM', available: true },
      { id: '5', time: '10:00 AM', available: false },
      { id: '6', time: '11:00 AM', available: true },
      { id: '7', time: '12:00 PM', available: true },
      { id: '8', time: '1:00 PM', available: false },
      { id: '9', time: '2:00 PM', available: true },
      { id: '10', time: '3:00 PM', available: true },
      { id: '11', time: '4:00 PM', available: true },
      { id: '12', time: '5:00 PM', available: true },
      { id: '13', time: '6:00 PM', available: true },
      { id: '14', time: '7:00 PM', available: false },
      { id: '15', time: '8:00 PM', available: true },
    ],
  },
];

export const sports = [
  { id: '1', name: 'All', icon: '🏅' },
  { id: '2', name: 'Pickleball', icon: '🏓' },
  { id: '3', name: 'Badminton', icon: '🏸' },
];
