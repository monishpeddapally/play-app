-- Insert a test venue (adjusts owner_id to match your user or removes constraint temporarily)
-- Option 1: If you have a user already, this will use that user's ID
INSERT INTO venues (id, owner_id, name, sport, location, distance, price, rating, image, images, amenities)
SELECT
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  COALESCE((SELECT id FROM auth.users LIMIT 1), '00000000-0000-0000-0000-000000000000'::uuid),
  'Seattle Badminton Club',
  'Badminton',
  'Kirkland, WA',
  '0 mi',
  25,
  4.8,
  'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800',
  ARRAY[
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800',
    'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=800',
    'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=800',
    'https://images.unsplash.com/photo-1519766304817-4f37bda74a26?w=800'
  ]::text[],
  ARRAY['Parking', 'Changing Room', 'Equipment Rental', 'Coaching', 'Pro Shop', 'Water']::text[]
ON CONFLICT (id) DO NOTHING;

-- Insert time slots for today
INSERT INTO venue_slots (id, venue_id, date, time, available)
VALUES
  ('slot-1', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '6:00 AM', true),
  ('slot-2', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '7:00 AM', true),
  ('slot-3', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '8:00 AM', true),
  ('slot-4', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '9:00 AM', true),
  ('slot-5', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '10:00 AM', false),
  ('slot-6', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '11:00 AM', true),
  ('slot-7', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '12:00 PM', true),
  ('slot-8', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '1:00 PM', false),
  ('slot-9', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '2:00 PM', true),
  ('slot-10', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '3:00 PM', true),
  ('slot-11', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '4:00 PM', true),
  ('slot-12', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '5:00 PM', true),
  ('slot-13', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '6:00 PM', true),
  ('slot-14', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '7:00 PM', false),
  ('slot-15', '550e8400-e29b-41d4-a716-446655440000', CURRENT_DATE::text, '8:00 PM', true)
ON CONFLICT (id) DO NOTHING;
