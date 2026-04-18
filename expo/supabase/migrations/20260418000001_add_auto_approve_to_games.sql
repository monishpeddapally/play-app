-- Add auto_approve flag to games so hosts can choose between:
--   * Open join (auto_approve = true): tapping "Join" puts the player
--     straight into the squad, no host intervention. Best for casual pickup
--     matches where the host just wants bodies on the field.
--   * Approval required (auto_approve = false, default): tapping "Request
--     to Join" creates a pending game_requests row that the host
--     approves/rejects. Today's existing behavior — keep as default so no
--     migration of old rows changes user-visible behavior.
ALTER TABLE games
  ADD COLUMN IF NOT EXISTS auto_approve BOOLEAN NOT NULL DEFAULT FALSE;

-- Simple index so future queries like "show me open games with auto-approve
-- on" stay cheap. Partial index on TRUE keeps it tiny.
CREATE INDEX IF NOT EXISTS idx_games_auto_approve
  ON games(auto_approve) WHERE auto_approve = TRUE;
