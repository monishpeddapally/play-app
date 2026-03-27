-- Update RLS policies to allow super_admin to manage all venues

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "Allow users to update their own venues" ON venues;
DROP POLICY IF EXISTS "Allow users to delete their own venues" ON venues;

-- Recreate policies with super_admin support
CREATE POLICY "Allow users and super_admins to update venues" ON venues
  FOR UPDATE USING (
    owner_id::uuid = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

CREATE POLICY "Allow users and super_admins to delete venues" ON venues
  FOR DELETE USING (
    owner_id::uuid = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Also update venue_slots policies to allow super_admins to manage all slots
DROP POLICY IF EXISTS "Allow venue owners to manage slots" ON venue_slots;

CREATE POLICY "Allow venue owners and super_admins to manage slots" ON venue_slots
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM venues
      WHERE venues.id = venue_slots.venue_id
      AND (
        venues.owner_id::uuid = auth.uid()
        OR
        EXISTS (
          SELECT 1 FROM users
          WHERE users.id = auth.uid()
          AND users.role = 'super_admin'
        )
      )
    )
  );
