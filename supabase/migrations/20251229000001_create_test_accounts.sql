-- Create test accounts for App Store review
-- These accounts demonstrate different user roles and features

-- Test User 1: End User (Standard Player)
-- Email: testuser@playapp.com
-- Password: TestUser2025!
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid,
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
-- Password: VenueOwner2025!
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000002'::uuid,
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
-- Password: SuperAdmin2025!
INSERT INTO users (id, name, email, password, role, stats, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000003'::uuid,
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

-- Create test venues owned by the venue owner
INSERT INTO venues (id, name, location, sport, price, owner_id, rating, image, created_at)
VALUES (
  '10000000-0000-0000-0000-000000000001'::uuid,
  'Test Pickleball Center',
  'San Francisco, CA',
  'Pickleball',
  25.00,
  '00000000-0000-0000-0000-000000000002',
  4.8,
  'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  sport = EXCLUDED.sport,
  price = EXCLUDED.price,
  owner_id = EXCLUDED.owner_id,
  rating = EXCLUDED.rating;

INSERT INTO venues (id, name, location, sport, price, owner_id, rating, image, created_at)
VALUES (
  '10000000-0000-0000-0000-000000000002'::uuid,
  'Downtown Courts',
  'Oakland, CA',
  'Pickleball',
  20.00,
  '00000000-0000-0000-0000-000000000002',
  4.5,
  'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800',
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  sport = EXCLUDED.sport,
  price = EXCLUDED.price,
  owner_id = EXCLUDED.owner_id,
  rating = EXCLUDED.rating;

COMMENT ON TABLE users IS 'Test accounts created for App Store review: testuser@playapp.com, venueowner@playapp.com, admin@playapp.com';
