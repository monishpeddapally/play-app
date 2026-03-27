-- Temporarily disable RLS on venues and venue_slots tables
-- Since Supabase Auth is not working properly, we'll handle permissions in app code

ALTER TABLE venues DISABLE ROW LEVEL SECURITY;
ALTER TABLE venue_slots DISABLE ROW LEVEL SECURITY;
