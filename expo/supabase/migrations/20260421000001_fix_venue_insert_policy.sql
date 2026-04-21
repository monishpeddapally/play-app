-- Fix venue INSERT policy: use same cast direction as UPDATE/DELETE policies.
-- The previous policy used auth.uid()::text = owner_id which fails when
-- owner_id is stored as uuid type. Consistent cast prevents silent INSERT failures.

DROP POLICY IF EXISTS "Allow users to insert their own venues" ON venues;

CREATE POLICY "Allow users to insert their own venues" ON venues
  FOR INSERT WITH CHECK (owner_id::uuid = auth.uid());
