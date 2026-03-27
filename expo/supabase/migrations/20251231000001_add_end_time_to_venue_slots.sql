-- Add end_time column to venue_slots table and rename time to start_time for clarity

-- Add end_time column
ALTER TABLE venue_slots ADD COLUMN IF NOT EXISTS end_time TEXT;

-- Rename time column to start_time for consistency
ALTER TABLE venue_slots RENAME COLUMN time TO start_time;

-- Update existing records to set end_time based on start_time (add 1 hour)
-- This handles both 12-hour format (e.g., "6:00 AM") and 24-hour format (e.g., "06:00")
UPDATE venue_slots
SET end_time = CASE
  -- Handle 24-hour format (HH:MM)
  WHEN start_time ~ '^\d{1,2}:\d{2}$' THEN
    CASE
      WHEN CAST(SPLIT_PART(start_time, ':', 1) AS INTEGER) < 23 THEN
        LPAD((CAST(SPLIT_PART(start_time, ':', 1) AS INTEGER) + 1)::TEXT, 2, '0') || ':' || SPLIT_PART(start_time, ':', 2)
      ELSE
        '00:' || SPLIT_PART(start_time, ':', 2)
    END
  -- Handle 12-hour format (H:MM AM/PM or HH:MM AM/PM)
  WHEN start_time ~ 'AM|PM' THEN
    CASE
      -- Special case: 11:XX AM -> 12:XX PM
      WHEN start_time ~ '^11:\d{2} AM$' THEN
        REPLACE(start_time, '11:', '12:') || REPLACE(SPLIT_PART(start_time, ' ', 2), 'AM', 'PM')
      -- Special case: 12:XX AM -> 1:XX AM
      WHEN start_time ~ '^12:\d{2} AM$' THEN
        '1:' || SPLIT_PART(SPLIT_PART(start_time, ':', 2), ' ', 1) || ' AM'
      -- Special case: 11:XX PM -> 12:XX AM
      WHEN start_time ~ '^11:\d{2} PM$' THEN
        REPLACE(start_time, '11:', '12:') || REPLACE(SPLIT_PART(start_time, ' ', 2), 'PM', 'AM')
      -- Special case: 12:XX PM -> 1:XX PM
      WHEN start_time ~ '^12:\d{2} PM$' THEN
        '1:' || SPLIT_PART(SPLIT_PART(start_time, ':', 2), ' ', 1) || ' PM'
      -- Regular increment: add 1 to hour
      ELSE
        (CAST(SPLIT_PART(start_time, ':', 1) AS INTEGER) + 1)::TEXT || ':' ||
        SPLIT_PART(SPLIT_PART(start_time, ':', 2), ' ', 1) || ' ' ||
        SPLIT_PART(start_time, ' ', 2)
    END
  ELSE start_time
END
WHERE end_time IS NULL;
