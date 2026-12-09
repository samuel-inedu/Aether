// Deadlines are stored as timestamptz plus the IANA zone they were set in.
// Business days are counted in that zone, so "3 business days" means the same thing to both sides.

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Calendar date (y, m, d) of an instant as seen in a zone. */
function zonedParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute"), s: get("second") };
}

/** Offset of a zone from UTC at an instant, in milliseconds. */
function offsetMs(instant: Date, timeZone: string): number {
  const p = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant when a wall-clock time happens in a zone. */
export function zonedTimeToUtc(y: number, m: number, d: number, h: number, min: number, timeZone: string): Date {
  const guess = new Date(Date.UTC(y, m - 1, d, h, min));
  const first = new Date(guess.getTime() - offsetMs(guess, timeZone));
  // Second pass settles DST edges.
  return new Date(guess.getTime() - offsetMs(first, timeZone));
}

export interface BusinessDayOptions {
  /** ISO dates (YYYY-MM-DD) in the deadline's zone that don't count, e.g. public holidays. */
  holidays?: readonly string[];
  /** Weekend days, 0 = Sunday. Default Saturday and Sunday. */
  weekend?: readonly number[];
}

/**
 * Adds business days to an instant, counted in `timeZone`, keeping the local time of day.
 * Starting on a weekend counts from the next business day.
 */
export function addBusinessDays(start: Date, days: number, timeZone: string, opts: BusinessDayOptions = {}): Date {
  if (!Number.isInteger(days) || days < 0) throw new RangeError("days must be a non-negative integer");
  if (!isValidTimeZone(timeZone)) throw new RangeError(`Unknown time zone: ${timeZone}`);
  const weekend = new Set(opts.weekend ?? [0, 6]);
  const holidays = new Set(opts.holidays ?? []);
  const local = zonedParts(start, timeZone);
  const cursor = new Date(Date.UTC(local.y, local.m - 1, local.d));
  const isOff = () => {
    const iso = cursor.toISOString().slice(0, 10);
    return weekend.has(cursor.getUTCDay()) || holidays.has(iso);
  };
  let left = days;
  while (left > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!isOff()) left--;
  }
  if (days === 0) while (isOff()) cursor.setUTCDate(cursor.getUTCDate() + 1);
  return zonedTimeToUtc(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, cursor.getUTCDate(), local.h, local.min, timeZone);
}

/** Whole business days from `from` to `to` in a zone (negative if `to` is earlier). */
export function businessDaysBetween(from: Date, to: Date, timeZone: string, opts: BusinessDayOptions = {}): number {
  const weekend = new Set(opts.weekend ?? [0, 6]);
  const holidays = new Set(opts.holidays ?? []);
  const a = zonedParts(from, timeZone);
  const b = zonedParts(to, timeZone);
  const start = Date.UTC(a.y, a.m - 1, a.d);
  const end = Date.UTC(b.y, b.m - 1, b.d);
  const sign = end >= start ? 1 : -1;
  let count = 0;
  for (let t = Math.min(start, end) + 86_400_000; t <= Math.max(start, end); t += 86_400_000) {
    const day = new Date(t);
    if (!weekend.has(day.getUTCDay()) && !holidays.has(day.toISOString().slice(0, 10))) count++;
  }
  return sign * count;
}

