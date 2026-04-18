-- Schedule the expire_stale_game_requests() function to run every 15
-- minutes via pg_cron. Supabase supports pg_cron on Free + Pro plans.
--
-- The net effect: a pending join request that crosses its expires_at
-- (default: created_at + 24h) will automatically flip to status='expired'
-- within 15 minutes of expiry, keeping the host's request queue clean
-- without any server code to deploy or maintain.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

DO $$ BEGIN
  PERFORM cron.unschedule('expire-stale-game-requests');
EXCEPTION WHEN OTHERS THEN
  -- No-op on first run when the job doesn't exist yet.
  NULL;
END $$;

SELECT cron.schedule(
  'expire-stale-game-requests',
  '*/15 * * * *',
  $$SELECT expire_stale_game_requests();$$
);
