-- Clean up any slots with null start_time (should not happen, but safety measure)
-- Delete slots that don't have valid start_time values

DELETE FROM venue_slots
WHERE start_time IS NULL OR start_time = '';
