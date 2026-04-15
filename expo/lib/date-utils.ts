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
