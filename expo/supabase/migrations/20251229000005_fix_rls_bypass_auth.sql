-- Restore database-enforced access controls for venue data.
-- App-side checks are not a production security boundary, so keep RLS on and
-- make the expected owner/super_admin policies explicit here.

ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE venue_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to venues" ON venues;
DROP POLICY IF EXISTS "Allow public read access to venue_slots" ON venue_slots;
DROP POLICY IF EXISTS "Allow users to insert their own venues" ON venues;
DROP POLICY IF EXISTS "Allow users to update their own venues" ON venues;
DROP POLICY IF EXISTS "Allow users to delete their own venues" ON venues;
DROP POLICY IF EXISTS "Allow users and super_admins to update venues" ON venues;
DROP POLICY IF EXISTS "Allow users and super_admins to delete venues" ON venues;
DROP POLICY IF EXISTS "Allow venue owners to manage slots" ON venue_slots;
DROP POLICY IF EXISTS "Allow venue owners and super_admins to manage slots" ON venue_slots;

CREATE POLICY "Allow public read access to venues" ON venues
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to venue_slots" ON venue_slots
  FOR SELECT USING (true);

CREATE POLICY "Allow users to insert their own venues" ON venues
  FOR INSERT WITH CHECK (auth.uid()::text = owner_id);

CREATE POLICY "Allow users and super_admins to update venues" ON venues
  FOR UPDATE USING (
    owner_id::uuid = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.role = 'super_admin'
    )
  );

CREATE POLICY "Allow users and super_admins to delete venues" ON venues
  FOR DELETE USING (
    owner_id::uuid = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.role = 'super_admin'
    )
  );

CREATE POLICY "Allow venue owners and super_admins to manage slots" ON venue_slots
  FOR ALL USING (
    EXISTS (
      SELECT 1
      FROM public.venues
      WHERE public.venues.id = venue_slots.venue_id
      AND (
        public.venues.owner_id::uuid = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.users
          WHERE public.users.id = auth.uid()
          AND public.users.role = 'super_admin'
        )
      )
    )
  );
