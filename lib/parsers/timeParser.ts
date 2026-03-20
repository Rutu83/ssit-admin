/**
 * Parse combined timing strings into start_time and end_time.
 * Handles formats like:
 *   "10:00am to 11:30am"
 *   "10:00 AM - 11:30 AM"
 *   "10:00-11:30"
 *   "2:00pm to 4:00pm"
 *   "14:00 to 16:00"
 */

export interface ParsedTime {
  start_time: string; // HH:MM (24h)
  end_time: string;   // HH:MM (24h)
}

/**
 * Convert a time string like "10:00am", "2:30 PM", "14:00" to 24h "HH:MM" format.
 */
function to24Hour(timeStr: string): string | null {
  const cleaned = timeStr.trim().toLowerCase();

  // Already 24h: "14:00"
  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = parseInt(match24[1], 10);
    const m = parseInt(match24[2], 10);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }

  // 12h with am/pm: "10:00am", "2:30 pm", "10:00:am"
  const match12 = cleaned.match(/^(\d{1,2}):(\d{2})(?::|\s)*(am|pm)$/);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = parseInt(match12[2], 10);
    const period = match12[3];

    if (period === "pm" && h !== 12) h += 12;
    if (period === "am" && h === 12) h = 0;

    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }

  return null;
}

/**
 * Parse a combined timing string into separate start and end times.
 * Returns null if the string cannot be parsed.
 */
export function parseTimingString(timing: string): ParsedTime | null {
  if (!timing) return null;

  // Split on "to", "-", "–", "—"
  const parts = timing.split(/\s+to\s+|\s*[-–—]\s*/i);
  if (parts.length !== 2) return null;

  const start = to24Hour(parts[0]);
  const end = to24Hour(parts[1]);

  if (!start || !end) return null;

  return { start_time: start, end_time: end };
}

/**
 * Normalize a standalone time string to 24h HH:MM format.
 * Returns original string if it cannot be parsed.
 */
export function normalizeTimeString(time: string): string {
  const result = to24Hour(time);
  return result ?? time;
}
