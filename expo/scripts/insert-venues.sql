-- Insert a test venue (adjusts owner_id to match your user or removes constraint temporarily)
-- Option 1: If you have a user already, this will use that user's ID
INSERT INTO venues (id, owner_id, name, sport, location, distance, price, rating, image, images, amenities)
SELECT
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  COALESCE((SELECT id FROM auth.users LIMIT 1), '00000000-0000-0000-0000-000000000000'::uuid),
  'Dixon Recreation Center',
  'Pickleball',
  'Corvallis, OR',
  '0 mi',
  10,
  4.6,
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
  ARRAY[
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
    'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800',
    'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=800',
    'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800'
  ]::text[],
  ARRAY['Parking', 'Locker Room', 'Equipment Rental', 'Water Fountain', 'Gym', 'Showers']::text[]
ON CONFLICT (id) DO NOTHING;

-- Insert time slots for today (1-hour slots with start_time and end_time)
INSERT INTO venue_slots (id, venue_id, date, start_time, end_time, is_available)
VALUES
  ('slot-1', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '06:00', '07:00', true),
  ('slot-2', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '07:00', '08:00', true),
  ('slot-3', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '08:00', '09:00', true),
  ('slot-4', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '09:00', '10:00', true),
  ('slot-5', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '10:00', '11:00', false),
  ('slot-6', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '11:00', '12:00', true),
  ('slot-7', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '12:00', '13:00', true),
  ('slot-8', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '13:00', '14:00', false),
  ('slot-9', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '14:00', '15:00', true),
  ('slot-10', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '15:00', '16:00', true),
  ('slot-11', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '16:00', '17:00', true),
  ('slot-12', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '17:00', '18:00', true),
  ('slot-13', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '18:00', '19:00', true),
  ('slot-14', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '19:00', '20:00', false),
  ('slot-15', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '20:00', '21:00', true)
ON CONFLICT (id) DO NOTHING;
