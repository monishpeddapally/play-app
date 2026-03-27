-- ============================================
-- Create games and game_participants tables
-- for the "Create & Join Games" feature
-- ============================================

-- Enable uuid extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- GAMES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  sport TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  max_players INTEGER NOT NULL DEFAULT 4,
  current_players INTEGER NOT NULL DEFAULT 1,
  skill_level TEXT NOT NULL DEFAULT 'intermediate',
  price_per_player NUMERIC,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT games_max_players_check CHECK (max_players >= 2 AND max_players <= 20),
  CONSTRAINT games_current_players_check CHECK (current_players >= 0 AND current_players <= max_players),
  CONSTRAINT games_skill_level_check CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  CONSTRAINT games_status_check CHECK (status IN ('open', 'full', 'cancelled', 'completed')),
  CONSTRAINT games_price_check CHECK (price_per_player IS NULL OR price_per_player >= 0)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_games_creator_id ON games(creator_id);
CREATE INDEX IF NOT EXISTS idx_games_venue_id ON games(venue_id);
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_games_date ON games(date);
CREATE INDEX IF NOT EXISTS idx_games_sport ON games(sport);
CREATE INDEX IF NOT EXISTS idx_games_date_start_time ON games(date, start_time);

-- ============================================
-- GAME PARTICIPANTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS game_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'joined',

  -- Constraints
  CONSTRAINT game_participants_status_check CHECK (status IN ('joined', 'cancelled')),
  CONSTRAINT game_participants_unique UNIQUE (game_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_game_participants_game_id ON game_participants(game_id);
CREATE INDEX IF NOT EXISTS idx_game_participants_user_id ON game_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_game_participants_status ON game_participants(status);

-- ============================================
-- DISABLE RLS (auth handled in tRPC layer)
-- Matches existing pattern from venues/venue_slots
-- ============================================
ALTER TABLE games DISABLE ROW LEVEL SECURITY;
ALTER TABLE game_participants DISABLE ROW LEVEL SECURITY;
