import { Venue } from '@/types';

const today = new Date().toISOString().split('T')[0];

export const venues: Venue[] = [
  {
    id: '1',
    owner_id: 'mock-owner-id',
    name: 'Dixon Recreation Center',
    sport: 'Pickleball',
    location: 'Corvallis, OR',
    distance: '0 mi',
    price: 10,
    rating: 4.6,
    phone: '+1-541-737-2643',
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
    images: [
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800',
      'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=800',
      'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800',
    ],
    amenities: ['Parking', 'Locker Room', 'Equipment Rental', 'Water Fountain', 'Gym', 'Showers'],
    availableSlots: [
      { id: '1', venue_id: '1', date: today, start_time: '6:00 AM', end_time: '7:00 AM', is_available: true },
      { id: '2', venue_id: '1', date: today, start_time: '7:00 AM', end_time: '8:00 AM', is_available: true },
      { id: '3', venue_id: '1', date: today, start_time: '8:00 AM', end_time: '9:00 AM', is_available: true },
      { id: '4', venue_id: '1', date: today, start_time: '9:00 AM', end_time: '10:00 AM', is_available: true },
      { id: '5', venue_id: '1', date: today, start_time: '10:00 AM', end_time: '11:00 AM', is_available: false },
      { id: '6', venue_id: '1', date: today, start_time: '11:00 AM', end_time: '12:00 PM', is_available: true },
      { id: '7', venue_id: '1', date: today, start_time: '12:00 PM', end_time: '1:00 PM', is_available: true },
      { id: '8', venue_id: '1', date: today, start_time: '1:00 PM', end_time: '2:00 PM', is_available: false },
      { id: '9', venue_id: '1', date: today, start_time: '2:00 PM', end_time: '3:00 PM', is_available: true },
      { id: '10', venue_id: '1', date: today, start_time: '3:00 PM', end_time: '4:00 PM', is_available: true },
      { id: '11', venue_id: '1', date: today, start_time: '4:00 PM', end_time: '5:00 PM', is_available: true },
      { id: '12', venue_id: '1', date: today, start_time: '5:00 PM', end_time: '6:00 PM', is_available: true },
      { id: '13', venue_id: '1', date: today, start_time: '6:00 PM', end_time: '7:00 PM', is_available: true },
      { id: '14', venue_id: '1', date: today, start_time: '7:00 PM', end_time: '8:00 PM', is_available: false },
      { id: '15', venue_id: '1', date: today, start_time: '8:00 PM', end_time: '9:00 PM', is_available: true },
    ],
  },
];

export const sports = [
  { id: '1', name: 'All', icon: '🏅' },
  { id: '2', name: 'Pickleball', icon: '🏓' },
  { id: '3', name: 'Badminton', icon: '🏸' },
  { id: '4', name: 'Basketball', icon: '🏀' },
  { id: '5', name: 'Tennis', icon: '🎾' },
];
