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
 * Format a Date to the 12-hour clock strings used by the games table,
 * e.g. "09:00 AM" or "1:15 PM".
 */
export const formatTime12Hour = (date: Date): string => {
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, '0')}:${minutes} ${meridiem}`;
};

/**
 * Derive a reasonable end time for a match when hosts only pick a start time.
 * We bias toward slightly generous windows so active matches don't disappear
 * too early from the UI.
 */
export const estimateGameEndTime = (
  dateStr: string,
  startTime: string,
  opts?: {
    format?: string | null;
    customOvers?: number | null;
    playersPerSide?: number | null;
  }
): string => {
  const start = parseGameDateTime(dateStr, startTime);
  if (isNaN(start.getTime())) return startTime;

  const format = opts?.format ?? null;
  const customOvers = opts?.customOvers ?? null;
  const playersPerSide = opts?.playersPerSide ?? null;

  let durationMinutes = 180; // safe default for typical cricket matches

  if (format === 'Net Session') {
    durationMinutes = 120;
  } else if (format === 'Box Cricket') {
    durationMinutes = 90;
  } else if (format === 'T10') {
    durationMinutes = 120;
  } else if (format === 'T20') {
    durationMinutes = 180;
  } else if (format === 'Tape Ball') {
    durationMinutes = 150;
  } else if (customOvers && customOvers > 0) {
    // Rough rule of thumb for community cricket:
    // ~6 min per over across both innings, plus setup/changeovers.
    durationMinutes = Math.max(90, Math.min(300, customOvers * 6 + 45));
  } else if (playersPerSide && playersPerSide <= 6) {
    durationMinutes = 120;
  }

  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  return formatTime12Hour(end);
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
