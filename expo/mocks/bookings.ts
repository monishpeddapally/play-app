import { Booking } from '@/types';

export const bookings: Booking[] = [
  {
    id: '1',
    userId: 'mock-user-id',
    venueName: 'Urban Sports Arena',
    sport: 'Badminton',
    date: 'Today, 15 Dec',
    time: '6:00 PM - 7:00 PM',
    price: 800,
    status: 'upcoming',
  },
  {
    id: '2',
    userId: 'mock-user-id',
    venueName: 'Ace Tennis Courts',
    sport: 'Tennis',
    date: 'Tomorrow, 16 Dec',
    time: '5:00 PM - 6:00 PM',
    price: 1200,
    status: 'upcoming',
  },
  {
    id: '3',
    userId: 'mock-user-id',
    venueName: 'Champions Football Turf',
    sport: 'Football',
    date: '10 Dec 2024',
    time: '7:00 PM - 8:00 PM',
    price: 2500,
    status: 'completed',
  },
];
