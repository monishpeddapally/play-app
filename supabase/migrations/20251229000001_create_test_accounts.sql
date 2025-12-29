-- Create test accounts for App Store review
-- These accounts demonstrate different user roles and features

-- Test User 1: End User (Standard Player)
-- Email: testuser@playapp.com
-- Password: TestUser2025! (hashed below)
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  'test-user-end-user-001',
  'Test User',
  'testuser@playapp.com',
  '$2b$10$rss3/jIFkqwAbLJusBRAsOzGefnQMoJPb8KpMMUYs0acpMIXk80Aq',
  'end_user',
  '{"games": 15, "hours": 12, "level": "Intermediate"}',
  NOW()
) ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  stats = EXCLUDED.stats;

-- Test User 2: Venue Owner
-- Email: venueowner@playapp.com
-- Password: VenueOwner2025! (hashed below)
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  'test-user-venue-owner-001',
  'Venue Owner',
  'venueowner@playapp.com',
  '$2b$10$oXiTwBiJjajh3A5SepFBaujCxuVGO4/hCGRsf1CrWAhgf1QYtv32K',
  'venue_owner',
  '{"games": 8, "hours": 6, "level": "Beginner"}',
  NOW()
) ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  stats = EXCLUDED.stats;

-- Test User 3: Super Admin
-- Email: admin@playapp.com
-- Password: SuperAdmin2025! (hashed below)
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  'test-user-super-admin-001',
  'Super Admin',
  'admin@playapp.com',
  '$2b$10$pSBk/Ghiq3FYfX09pdrSUeaTPsuOi0/gVt0U4n.rFbldR2Tbf0Ueu',
  'super_admin',
  '{"games": 42, "hours": 35, "level": "Advanced"}',
  NOW()
) ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  stats = EXCLUDED.stats;

-- Create a test venue owned by the venue owner
INSERT INTO venues (id, name, location, description, sport, price_per_hour, owner_id, rating, image_url, created_at)
VALUES (
  'test-venue-001',
  'Test Pickleball Center',
  'San Francisco, CA',
  'Premium indoor pickleball facility with 6 courts. Perfect for all skill levels. Climate controlled with professional lighting and viewing areas.',
  'Pickleball',
  25.00,
  'test-user-venue-owner-001',
  4.8,
  'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  description = EXCLUDED.description,
  sport = EXCLUDED.sport,
  price_per_hour = EXCLUDED.price_per_hour,
  owner_id = EXCLUDED.owner_id,
  rating = EXCLUDED.rating;

-- Create another test venue for admin demonstration
INSERT INTO venues (id, name, location, description, sport, price_per_hour, owner_id, rating, image_url, created_at)
VALUES (
  'test-venue-002',
  'Downtown Courts',
  'Oakland, CA',
  'Outdoor pickleball courts with great city views. 4 courts available for booking. Well-maintained surfaces and equipment.',
  'Pickleball',
  20.00,
  'test-user-venue-owner-001',
  4.5,
  'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  description = EXCLUDED.description,
  sport = EXCLUDED.sport,
  price_per_hour = EXCLUDED.price_per_hour,
  owner_id = EXCLUDED.owner_id,
  rating = EXCLUDED.rating;

-- Create time slots for the test venues (next 7 days)
-- This will create morning and evening slots
DO $$
DECLARE
  date_offset INT;
  current_date DATE;
  venue_id TEXT;
BEGIN
  FOR venue_id IN SELECT id FROM venues WHERE id LIKE 'test-venue-%' LOOP
    FOR date_offset IN 0..6 LOOP
      current_date := CURRENT_DATE + date_offset;

      -- Morning slots (9 AM - 12 PM)
      INSERT INTO venue_slots (venue_id, date, time, available)
      VALUES
        (venue_id, current_date, '09:00', true),
        (venue_id, current_date, '10:00', true),
        (venue_id, current_date, '11:00', true),
        (venue_id, current_date, '12:00', true)
      ON CONFLICT (venue_id, date, time) DO UPDATE SET available = EXCLUDED.available;

      -- Afternoon slots (2 PM - 5 PM)
      INSERT INTO venue_slots (venue_id, date, time, available)
      VALUES
        (venue_id, current_date, '14:00', true),
        (venue_id, current_date, '15:00', true),
        (venue_id, current_date, '16:00', true),
        (venue_id, current_date, '17:00', true)
      ON CONFLICT (venue_id, date, time) DO UPDATE SET available = EXCLUDED.available;

      -- Evening slots (6 PM - 9 PM)
      INSERT INTO venue_slots (venue_id, date, time, available)
      VALUES
        (venue_id, current_date, '18:00', true),
        (venue_id, current_date, '19:00', true),
        (venue_id, current_date, '20:00', true),
        (venue_id, current_date, '21:00', true)
      ON CONFLICT (venue_id, date, time) DO UPDATE SET available = EXCLUDED.available;
    END LOOP;
  END LOOP;
END $$;

-- Create a sample booking for the end user (to show booking history)
INSERT INTO bookings (user_id, venue_id, date, time, status, created_at)
VALUES (
  'test-user-end-user-001',
  'test-venue-001',
  CURRENT_DATE + 2, -- Booking 2 days from now
  '10:00',
  'confirmed',
  NOW()
) ON CONFLICT DO NOTHING;

-- Mark that slot as unavailable since it's booked
UPDATE venue_slots
SET available = false
WHERE venue_id = 'test-venue-001'
  AND date = CURRENT_DATE + 2
  AND time = '10:00';

COMMENT ON TABLE users IS 'Test accounts created for App Store review: testuser@playapp.com, venueowner@playapp.com, admin@playapp.com';
