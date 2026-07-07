"use strict";

/**
 * Canonical UTC datetime utilities.
 *
 * Storage/API: UTC instants as ISO-8601 with Z suffix.
 * Calendar-day business rules: evaluated in APP_TIMEZONE (default Africa/Addis_Ababa).
 */

const DEFAULT_APP_TIMEZONE =
  process.env.APP_TIMEZONE || "Africa/Addis_Ababa";

/** @returns {string} IANA timezone for org calendar-day rules */
function getAppTimeZone() {
  return DEFAULT_APP_TIMEZONE;
}

/** @returns {Date} Current instant (UTC internally) */
function nowUtc() {
  return new Date();
}

/**
 * Parse an ISO-8601 datetime (must include Z or numeric offset).
 * Rejects timezone-less datetime-local strings — clients must send UTC ISO.
 * @param {unknown} value
 * @returns {Date|null}
 */
function parseUtcIso(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }

  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** @param {Date} date */
function toUtcIso(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/**
 * @param {Date} date
 * @param {string} [timeZone]
 */
function getZonedParts(date, timeZone = getAppTimeZone()) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  return parts;
}

function calendarDayKey(date, timeZone = getAppTimeZone()) {
  const p = getZonedParts(date, timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

function isSameCalendarDayInZone(a, b, timeZone = getAppTimeZone()) {
  if (!a || !b) return false;
  return calendarDayKey(a, timeZone) === calendarDayKey(b, timeZone);
}

/**
 * Last millisecond of the calendar day containing `instant` in `timeZone`.
 * @param {Date} instant
 * @param {string} [timeZone]
 */
function endOfCalendarDayInZone(instant, timeZone = getAppTimeZone()) {
  const dayKey = calendarDayKey(instant, timeZone);
  let low = instant.getTime() - 36 * 60 * 60 * 1000;
  let high = instant.getTime() + 36 * 60 * 60 * 1000;
  let best = instant.getTime();

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midDate = new Date(mid);
    if (calendarDayKey(midDate, timeZone) === dayKey) {
      best = mid;
      low = mid + 1;
    } else if (calendarDayKey(midDate, timeZone) < dayKey) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  let end = new Date(best);
  while (
    calendarDayKey(new Date(end.getTime() + 1000), timeZone) === dayKey
  ) {
    end = new Date(end.getTime() + 1000);
  }
  return end;
}

function addHoursUtc(date, hours) {
  return new Date(date.getTime() + Number(hours) * 3600000);
}

function addMinutesUtc(date, minutes) {
  return new Date(date.getTime() + Number(minutes) * 60000);
}

/**
 * Inclusive UTC range for a calendar date filter (YYYY-MM-DD) in org timezone.
 */
function dateOnlyToUtcRange(dateStr, timeZone = getAppTimeZone()) {
  if (!dateStr || typeof dateStr !== "string") return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const [, y, m, d] = match;
  const noonUtc = Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0);
  const probe = new Date(noonUtc);
  const dayKey = `${y}-${m}-${d}`;

  let low = probe.getTime() - 36 * 60 * 60 * 1000;
  let high = probe.getTime() + 36 * 60 * 60 * 1000;
  let startMs = probe.getTime();

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const key = calendarDayKey(new Date(mid), timeZone);
    if (key === dayKey) {
      startMs = mid;
      high = mid - 1;
    } else if (key < dayKey) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const start = new Date(startMs);
  while (calendarDayKey(new Date(startMs - 1000), timeZone) === dayKey) {
    startMs -= 1000;
  }

  const end = endOfCalendarDayInZone(new Date(startMs), timeZone);
  return { start: new Date(startMs), end };
}

function schedulesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Format UTC instant for user-facing messages in org timezone.
 * @param {Date|string} value
 * @param {string} [timeZone]
 */
function formatDisplayInZone(
  value,
  timeZone = getAppTimeZone(),
  options = {}
) {
  const date = value instanceof Date ? value : parseUtcIso(value);
  if (!date) return "—";

  return date.toLocaleString("en-ET", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  });
}

/**
 * e.g. "June 15, 2026, at 9:00 AM - 11:59 PM" for invitation messages.
 */
function formatSessionInvitationDateTimeRange(
  startValue,
  endValue,
  timeZone = getAppTimeZone()
) {
  const start = startValue instanceof Date ? startValue : parseUtcIso(startValue);
  const end = endValue instanceof Date ? endValue : parseUtcIso(endValue);
  if (!start || !end) return "—";

  const datePart = start.toLocaleString("en-US", {
    timeZone,
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const startTime = start.toLocaleString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const endTime = end.toLocaleString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${datePart}, at ${startTime} - ${endTime}`;
}

function parseFilterDateStart(value) {
  const parsed = parseUtcIso(value);
  if (parsed) return parsed;
  const range = dateOnlyToUtcRange(value);
  return range?.start ?? null;
}

function parseFilterDateEnd(value) {
  const parsed = parseUtcIso(value);
  if (parsed) return parsed;
  const range = dateOnlyToUtcRange(value);
  return range?.end ?? null;
}

/**
 * Convert a calendar date + local time (HH:mm) in org timezone to a UTC Date.
 * @param {string} dateStr YYYY-MM-DD
 * @param {string} timeStr HH:mm
 * @param {string} [timeZone]
 * @returns {Date|null}
 */
function zonedLocalDateTimeToUtc(dateStr, timeStr, timeZone = getAppTimeZone()) {
  const range = dateOnlyToUtcRange(dateStr, timeZone);
  if (!range) return null;

  const match = String(timeStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  for (
    let t = range.start.getTime();
    t <= range.end.getTime();
    t += 60_000
  ) {
    const candidate = new Date(t);
    const parts = getZonedParts(candidate, timeZone);
    if (
      Number(parts.hour) === hour &&
      Number(parts.minute) === minute &&
      Number(parts.second) === 0
    ) {
      return candidate;
    }
  }

  return null;
}

/**
 * @param {string} dateStr YYYY-MM-DD
 * @param {string} [timeZone]
 */
function isMondayDateString(dateStr, timeZone = getAppTimeZone()) {
  const range = dateOnlyToUtcRange(dateStr, timeZone);
  if (!range) return false;

  const probe = new Date(range.start.getTime() + 12 * 60 * 60 * 1000);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
  }).format(probe);

  return weekday === "Monday";
}

module.exports = {
  DEFAULT_APP_TIMEZONE,
  getAppTimeZone,
  nowUtc,
  parseUtcIso,
  toUtcIso,
  getZonedParts,
  calendarDayKey,
  isSameCalendarDayInZone,
  endOfCalendarDayInZone,
  addHoursUtc,
  addMinutesUtc,
  dateOnlyToUtcRange,
  parseFilterDateStart,
  parseFilterDateEnd,
  schedulesOverlap,
  formatDisplayInZone,
  formatSessionInvitationDateTimeRange,
  zonedLocalDateTimeToUtc,
  isMondayDateString,
};
