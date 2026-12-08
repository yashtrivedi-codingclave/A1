/**
 * Business hours utilities.
 * All logic runs in the store's time zone: America/Chicago
 */

export const STORE_TZ = "America/Chicago";

export type DayHours = {
  dayOfWeek: number; // 0=Sun … 6=Sat
  openTime: string | null; // "09:00"
  closeTime: string | null; // "19:00"
  isClosed: boolean;
};

export type StoreStatus =
  | { open: true; closesAt: string }
  | { open: false; nextOpen: string | null };

/** Format "09:00" → "9:00 AM" */
export function formatTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const ampm = h < 12 ? "AM" : "PM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

/** Convert "09:00" to minutes since midnight */
function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Get current date/time in store timezone */
function nowInStoreZone(): { dayOfWeek: number; minutesSinceMidnight: number } {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: STORE_TZ,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const now = new Date();
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value])
  );

  const dayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  const dayOfWeek = dayMap[parts.weekday] ?? 0;
  const minutesSinceMidnight =
    parseInt(parts.hour) * 60 + parseInt(parts.minute);

  return { dayOfWeek, minutesSinceMidnight };
}

/** Determine if the store is currently open */
export function getStoreStatus(hours: DayHours[]): StoreStatus {
  const { dayOfWeek, minutesSinceMidnight } = nowInStoreZone();
  const today = hours.find((h) => h.dayOfWeek === dayOfWeek);

  if (today && !today.isClosed && today.openTime && today.closeTime) {
    const open = toMinutes(today.openTime);
    const close = toMinutes(today.closeTime);
    if (minutesSinceMidnight >= open && minutesSinceMidnight < close) {
      return { open: true, closesAt: formatTime(today.closeTime) };
    }
  }

  // Find next opening day
  for (let i = 1; i <= 7; i++) {
    const nextDay = (dayOfWeek + i) % 7;
    const nextHours = hours.find((h) => h.dayOfWeek === nextDay);
    if (nextHours && !nextHours.isClosed && nextHours.openTime) {
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const label =
        i === 1 ? "Tomorrow" : dayNames[nextDay];
      return {
        open: false,
        nextOpen: `${label} at ${formatTime(nextHours.openTime)}`,
      };
    }
  }

  return { open: false, nextOpen: null };
}

/** Default hours used in seed */
export const DEFAULT_HOURS: Omit<DayHours, "id">[] = [
  { dayOfWeek: 0, openTime: "12:00", closeTime: "17:00", isClosed: false }, // Sun
  { dayOfWeek: 1, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Mon
  { dayOfWeek: 2, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Tue
  { dayOfWeek: 3, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Wed
  { dayOfWeek: 4, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Thu
  { dayOfWeek: 5, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Fri
  { dayOfWeek: 6, openTime: "09:00", closeTime: "19:00", isClosed: false }, // Sat
];
