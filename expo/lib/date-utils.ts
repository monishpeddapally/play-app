// Format a Date to YYYY-MM-DD in local timezone (avoids UTC shift from toISOString)
export const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parse a game date + 12-hour time string into a Date object.
 * Handles formats like "09:00 AM", "12:30 PM", "1:00 PM".
 * Falls back to NaN-safe behavior if format is unexpected.
 */
export const parseGameDateTime = (dateStr: string, timeStr: string): Date => {
  // Try parsing "HH:MM AM/PM"
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const meridiem = match[3].toUpperCase();
    if (meridiem === 'PM' && hours !== 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    const h = String(hours).padStart(2, '0');
    const m = String(minutes).padStart(2, '0');
    return new Date(`${dateStr}T${h}:${m}:00`);
  }
  // Fallback: maybe it's already 24-hour
  return new Date(`${dateStr}T${timeStr}`);
};

/**
 * Returns true if a match should still be considered upcoming (i.e. not yet
 * over). Used by the home screen's browse list and the activity screen's
 * upcoming/past split so that a 9am match isn't still showing as "upcoming"
 * at 2pm the same day.
 *
 * Logic, most-precise-first:
 *   1. If end_time is set, match is past once end_time has passed.
 *   2. Else if start_time is set, assume a typical match window and treat
 *      it as over start_time + 3h (enough for a T20; generous enough that
 *      we don't yank it off the board while players are still on the pitch).
 *   3. Else fall back to date-only: past once the calendar day rolls over.
 *
 * `now` is an injectable clock for tests; defaults to Date.now().
 */
export const isGameUpcoming = (
  game: { date: string; start_time?: string | null; end_time?: string | null },
  now: Date = new Date()
): boolean => {
  const MATCH_BUFFER_MS = 3 * 60 * 60 * 1000; // 3h fallback window

  // Only trust end_time when it's actually a distinct time from start_time.
  // create-game historically set end_time = start_time as a placeholder,
  // which would make every match instantly "past" the moment its start
  // minute rolled over. If they're equal, fall through to the buffer.
  if (game.end_time && game.end_time !== game.start_time) {
    const end = parseGameDateTime(game.date, game.end_time);
    if (!isNaN(end.getTime())) return end.getTime() > now.getTime();
  }

  if (game.start_time) {
    const start = parseGameDateTime(game.date, game.start_time);
    if (!isNaN(start.getTime())) {
      return start.getTime() + MATCH_BUFFER_MS > now.getTime();
    }
  }

  // Last resort: keep it upcoming through the end of the stored date.
  const endOfDay = new Date(`${game.date}T23:59:59`);
  return endOfDay.getTime() > now.getTime();
};
