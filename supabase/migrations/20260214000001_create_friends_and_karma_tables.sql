-- ============================================
-- Create friendships, karma, and related tables
-- for Friends System + Karma/Rewards feature
-- ============================================

-- Enable uuid extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ALTER USERS TABLE
-- Add columns for karma and bio
-- ============================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS total_karma INTEGER NOT NULL DEFAULT 0;

-- ============================================
-- FRIENDSHIPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS friendships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT friendships_status_check CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
  CONSTRAINT friendships_no_self_friend CHECK (requester_id != addressee_id),
  CONSTRAINT friendships_unique_pair UNIQUE (requester_id, addressee_id)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_friendships_requester ON friendships(requester_id);
CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON friendships(status);
CREATE INDEX IF NOT EXISTS idx_friendships_requester_status ON friendships(requester_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_addressee_status ON friendships(addressee_id, status);

-- ============================================
-- KARMA POINTS TABLE
-- Individual karma point transactions
-- ============================================
CREATE TABLE IF NOT EXISTS karma_points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  action TEXT NOT NULL,
  reference_id TEXT,
  reference_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT karma_points_positive CHECK (points > 0),
  CONSTRAINT karma_action_check CHECK (action IN (
    'BOOKING_COMPLETED', 'GAME_JOINED', 'GAME_CREATED',
    'GAME_COMPLETED', 'FRIEND_INVITED', 'FRIEND_ACCEPTED',
    'FEED_POST_CREATED', 'FIRST_BOOKING', 'FIRST_GAME'
  ))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_karma_points_user ON karma_points(user_id);
CREATE INDEX IF NOT EXISTS idx_karma_points_user_created ON karma_points(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_karma_points_action ON karma_points(action);

-- ============================================
-- KARMA SUMMARY TABLE
-- Aggregated karma stats per user (upserted)
-- ============================================
CREATE TABLE IF NOT EXISTS karma_summary (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_points INTEGER NOT NULL DEFAULT 0,
  current_badge TEXT NOT NULL DEFAULT 'rookie',
  games_played INTEGER NOT NULL DEFAULT 0,
  games_hosted INTEGER NOT NULL DEFAULT 0,
  bookings_made INTEGER NOT NULL DEFAULT 0,
  friends_invited INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT karma_badge_check CHECK (current_badge IN ('rookie', 'player', 'champion', 'legend', 'mvp')),
  CONSTRAINT karma_total_points_check CHECK (total_points >= 0)
);

-- Index for leaderboard queries
CREATE INDEX IF NOT EXISTS idx_karma_summary_total_points ON karma_summary(total_points DESC);
CREATE INDEX IF NOT EXISTS idx_karma_summary_badge ON karma_summary(current_badge);

-- ============================================
-- FOREIGN KEY REFERENCES FOR JOINS
-- These named constraints allow Supabase PostgREST
-- to resolve joins like:
--   friendships -> users (as requester / addressee)
--   karma_summary -> users
-- ============================================

-- The foreign keys on friendships already reference users(id)
-- but we need to ensure PostgREST can identify them by name.
-- Since the columns are already created with REFERENCES above,
-- PostgREST will use the constraint names automatically.
-- We name them explicitly if the inline REFERENCES didn't:

-- (The inline REFERENCES in CREATE TABLE auto-generates
--  constraint names like friendships_requester_id_fkey
--  and friendships_addressee_id_fkey, which is what our
--  provider code expects for Supabase join syntax.)

-- ============================================
-- DISABLE RLS (auth handled in tRPC layer)
-- Matches existing pattern from games/game_participants
-- ============================================
ALTER TABLE friendships DISABLE ROW LEVEL SECURITY;
ALTER TABLE karma_points DISABLE ROW LEVEL SECURITY;
ALTER TABLE karma_summary DISABLE ROW LEVEL SECURITY;
