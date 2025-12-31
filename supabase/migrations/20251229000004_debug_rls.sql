-- Temporary debug: Create a policy that allows all super_admins to delete without checking owner_id
-- This will help us verify if the role check is working

DROP POLICY IF EXISTS "Allow users and super_admins to delete venues" ON venues;

CREATE POLICY "Allow users and super_admins to delete venues" ON venues
  FOR DELETE USING (
    owner_id::uuid = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid()
      AND public.users.role = 'super_admin'
    )
  );
