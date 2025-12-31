-- Rename available column to is_available for consistency
-- This migration is safe to run even if the column has already been renamed

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'venue_slots' AND column_name = 'available'
  ) THEN
    ALTER TABLE venue_slots RENAME COLUMN available TO is_available;
  END IF;
END $$;
