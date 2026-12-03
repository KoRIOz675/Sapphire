// Calendar day keys ("YYYY-MM-DD") in the user's local timezone. Actions are
// stored as UTC ISO strings, so slicing the first 10 characters gives the UTC
// day, which is the wrong cell for anyone not on UTC.

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day of a Date. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export type WeekdayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** Weekdays, Monday first. The names are `calendar.weekdays.<key>` in the locale files. */
export const WEEKDAY_KEYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** Weekday of a Date's local calendar day. */
export function weekdayKey(d: Date): WeekdayKey {
  return WEEKDAY_KEYS[(d.getDay() + 6) % 7];
}

/** Milliseconds from `now` to the next local midnight (DST-aware: not always 24h a day). */
export function msUntilNextDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/**
 * First day of the month `n` months away from `d`. Starts from the 1st because
 * `setMonth` on the 29th-31st overflows into the following month when the
 * target month is shorter (31 Jan + 1 month = 3 Mar).
 */
export function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

/** Local calendar day an action is scheduled on. */
export function actionDayKey(iso: string): string {
  // A bare date (older CSV imports) already is a calendar day; parsing it would
  // make it UTC midnight and shift it to the previous day west of UTC.
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return dayKey(new Date(iso));
}
