import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://oujjhnxozcxpevmuogfv.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91ampobnhvemN4cGV2bXVvZ2Z2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MDU2NzIsImV4cCI6MjA4MTI4MTY3Mn0.StQjrhfN6smsfoIG4djqDUSNkHAaNpGLsB8xgdOM5VU';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const today = new Date().toISOString().split('T')[0];

async function seedDatabase() {
  console.log('Starting database seed...');

  // Seed venue
  const venue = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    owner_id: '00000000-0000-0000-0000-000000000000',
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
  };

  console.log('Inserting venue...');
  const { data: venueData, error: venueError } = await supabase
    .from('venues')
    .upsert(venue)
    .select();

  if (venueError) {
    console.error('Error inserting venue:', venueError);
    return;
  }

  console.log('Venue inserted:', venueData);

  // Seed time slots
  const slots = [
    { id: '1', venue_id: venue.id, date: today, time: '6:00 AM', available: true },
    { id: '2', venue_id: venue.id, date: today, time: '7:00 AM', available: true },
    { id: '3', venue_id: venue.id, date: today, time: '8:00 AM', available: true },
    { id: '4', venue_id: venue.id, date: today, time: '9:00 AM', available: true },
    { id: '5', venue_id: venue.id, date: today, time: '10:00 AM', available: false },
    { id: '6', venue_id: venue.id, date: today, time: '11:00 AM', available: true },
    { id: '7', venue_id: venue.id, date: today, time: '12:00 PM', available: true },
    { id: '8', venue_id: venue.id, date: today, time: '1:00 PM', available: false },
    { id: '9', venue_id: venue.id, date: today, time: '2:00 PM', available: true },
    { id: '10', venue_id: venue.id, date: today, time: '3:00 PM', available: true },
    { id: '11', venue_id: venue.id, date: today, time: '4:00 PM', available: true },
    { id: '12', venue_id: venue.id, date: today, time: '5:00 PM', available: true },
    { id: '13', venue_id: venue.id, date: today, time: '6:00 PM', available: true },
    { id: '14', venue_id: venue.id, date: today, time: '7:00 PM', available: false },
    { id: '15', venue_id: venue.id, date: today, time: '8:00 PM', available: true },
  ];

  console.log('Inserting time slots...');
  const { data: slotsData, error: slotsError } = await supabase
    .from('venue_slots')
    .upsert(slots)
    .select();

  if (slotsError) {
    console.error('Error inserting slots:', slotsError);
    return;
  }

  console.log('Slots inserted:', slotsData?.length);
  console.log('Database seed complete!');
}

seedDatabase();
