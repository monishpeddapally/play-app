-- ================================================================
-- Post-match + real-time status signals + request expiration
-- ================================================================
-- This migration adds the columns that back Batch D features:
--
--  1. Basic scorecard (item 14): hosts enter who won and how many runs
--     each team scored. Optional free-text notes for man-of-the-match etc.
--  2. "Did you play?" + MVP (item 13): simplified post-match flow that
--     replaces the 4-category player_ratings grid with one question
--     ("did you show up?") plus one vote ("who was the MVP?"). We keep
--     the existing player_ratings table untouched for backwards
--     compatibility, but newer clients write the lighter data here.
--  3. Arrival status (item 15): one-tap "On my way" / "Running late" /
--     "Can't make it" / "Arrived" that teammates can see in real time.
--  4. Expire stale join requests (item 16): track expires_at on each
--     request so the client can ignore (and a cron can hard-expire)
--     stuck 24h+ pending rows.

-- ------- 1. SCORECARD COLUMNS ON GAMES -------

ALTER TABLE games
  ADD COLUMN IF NOT EXISTS team_a_runs INTEGER,
  ADD COLUMN IF NOT EXISTS team_b_runs INTEGER,
  ADD COLUMN IF NOT EXISTS winning_team TEXT,
  ADD COLUMN IF NOT EXISTS result_notes TEXT;

-- Constrain winning_team to the allowed enum-ish values without
-- using a real enum (easier to evolve).
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'games_winning_team_check'
  ) THEN
    ALTER TABLE games
      ADD CONSTRAINT games_winning_team_check
      CHECK (winning_team IS NULL OR winning_team IN ('A', 'B', 'tie'));
  END IF;
END $$;

-- ------- 2. DID-YOU-PLAY + MVP ON PARTICIPANTS -------

ALTER TABLE game_participants
  -- NULL = not yet asked, TRUE = showed up, FALSE = no-show. We keep it
  -- nullable so the post-match prompt can distinguish "haven't answered"
  -- from "said no".
  ADD COLUMN IF NOT EXISTS attended BOOLEAN,
  -- Every attendee can cast one MVP vote for another attendee. Storing
  -- the vote on the voter's own participant row makes it trivial to
  -- enforce "one vote per player per game" without an extra table.
  ADD COLUMN IF NOT EXISTS mvp_vote_user_id UUID REFERENCES users(id) ON DELETE SET NULL;

-- ------- 3. ARRIVAL STATUS ON PARTICIPANTS -------

ALTER TABLE game_participants
  ADD COLUMN IF NOT EXISTS arrival_status TEXT,
  ADD COLUMN IF NOT EXISTS arrival_status_updated_at TIMESTAMPTZ;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'game_participants_arrival_status_check'
  ) THEN
    ALTER TABLE game_participants
      ADD CONSTRAINT game_participants_arrival_status_check
      CHECK (arrival_status IS NULL OR arrival_status IN ('on_the_way', 'running_late', 'cant_make_it', 'arrived'));
  END IF;
END $$;

-- ------- 4. EXPIRING JOIN REQUESTS -------

ALTER TABLE game_requests
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- Default new pending requests to expire in 24h. Existing rows get
-- back-filled on migration so an old stuck request isn't immortal.
UPDATE game_requests
   SET expires_at = created_at + INTERVAL '24 hours'
 WHERE expires_at IS NULL;

ALTER TABLE game_requests
  ALTER COLUMN expires_at SET DEFAULT (NOW() + INTERVAL '24 hours');

-- Broaden the status enum to include 'expired' so we can mark timed-out
-- requests without losing the record (useful for reliability tracking).
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'game_requests_status_check'
  ) THEN
    ALTER TABLE game_requests DROP CONSTRAINT game_requests_status_check;
  END IF;
END $$;

ALTER TABLE game_requests
  ADD CONSTRAINT game_requests_status_check
  CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'cancelled'));

-- Index for the cron that flips expired requests
CREATE INDEX IF NOT EXISTS idx_game_requests_pending_expires
  ON game_requests(expires_at)
  WHERE status = 'pending';
