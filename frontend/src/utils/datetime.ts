/**
 * Canonical datetime utilities for the frontend.
 *
 * - API/storage: ISO-8601 UTC (with Z)
 * - datetime-local inputs: browser local wall time
 * - Display: browser local timezone (preserves user's intended local time)
 */

const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Parse `yyyy-MM-dd'T'HH:mm` as local wall time (datetime-local). */
export function parseDatetimeLocal(value: string): Date {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid datetime-local value: ${value}`);
  }
  const [, y, m, d, hh, mm] = match.map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/** Convert datetime-local string to ISO UTC for API submission. */
export function datetimeLocalToUtcIso(value: string): string {
  if (!value) throw new Error("Empty datetime value");
  if (!DATETIME_LOCAL_RE.test(value.trim())) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid datetime value: ${value}`);
    }
    return parsed.toISOString();
  }
  return parseDatetimeLocal(value).toISOString();
}

/** Convert API UTC ISO to datetime-local for form inputs. */
export function utcIsoToDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Optional datetime-local → ISO UTC; returns undefined for empty. */
export function optionalDatetimeLocalToUtcIso(
  value?: string | null
): string | undefined {
  if (!value?.trim()) return undefined;
  return datetimeLocalToUtcIso(value);
}

/** Date-only filter (YYYY-MM-DD) → UTC start of local calendar day. */
export function dateOnlyToUtcStart(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

/** Date-only filter (YYYY-MM-DD) → UTC end of local calendar day. */
export function dateOnlyToUtcEnd(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

/** Format UTC ISO for display in the user's browser timezone. */
export function formatUtcForDisplay(
  iso: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  }
): string {
  if (!iso) return "—";
  const date = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, options);
}

/** Normalize schedule form payload before API submission. */
export function normalizeSchedulePayload<
  T extends {
    start_date: string;
    end_date: string;
    check_in_start?: string;
    check_in_end?: string;
  },
>(data: T): T {
  return {
    ...data,
    start_date: datetimeLocalToUtcIso(data.start_date),
    end_date: datetimeLocalToUtcIso(data.end_date),
    ...(data.check_in_start?.trim()
      ? { check_in_start: datetimeLocalToUtcIso(data.check_in_start) }
      : { check_in_start: undefined }),
    ...(data.check_in_end?.trim()
      ? { check_in_end: datetimeLocalToUtcIso(data.check_in_end) }
      : { check_in_end: undefined }),
  };
}

export function schedulesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart < bEnd && aEnd > bStart;
}
