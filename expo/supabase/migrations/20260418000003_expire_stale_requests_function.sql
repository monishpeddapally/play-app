-- A small helper that flips any pending game_requests whose expires_at
-- is in the past to status='expired'. Designed to be called by:
--   - a Supabase cron schedule (pg_cron), OR
--   - a Supabase Edge Function triggered on a schedule, OR
--   - manually by admins
--
-- Returns the number of rows flipped, so callers can log / alert.
CREATE OR REPLACE FUNCTION expire_stale_game_requests()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  affected INTEGER;
BEGIN
  WITH updated AS (
    UPDATE game_requests
       SET status = 'expired'
     WHERE status = 'pending'
       AND expires_at IS NOT NULL
       AND expires_at < NOW()
    RETURNING id
  )
  SELECT COUNT(*) INTO affected FROM updated;

  RETURN affected;
END;
$$;

-- Grant execute to the authenticated role so a server component (or
-- future Edge Function) can call it. We deliberately do NOT grant to
-- anon — this is an administrative/background task.
GRANT EXECUTE ON FUNCTION expire_stale_game_requests() TO authenticated;

COMMENT ON FUNCTION expire_stale_game_requests() IS
  'Flips pending game_requests past their expires_at to status=expired. Call on a schedule (pg_cron / edge function) every ~15 minutes.';
