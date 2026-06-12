"use strict";

/** Maximum session length when it fits inside the start day. */
const MAX_SCHEDULE_DURATION_MS = 24 * 60 * 60 * 1000;
const MAX_SCHEDULE_DURATION_HOURS = 24;

function parseScheduleDate(value) {
  if (value == null || value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isSameCalendarDay(start, end) {
  return (
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate()
  );
}

function endOfCalendarDay(date) {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

function getScheduleDurationMs(start, end) {
  return end.getTime() - start.getTime();
}

/**
 * Latest allowed end for a session: min(start + 24h, end of start calendar day).
 * e.g. start at 23:00 → ends at 23:59:59 same day (1 hour).
 */
function maxScheduleEnd(start) {
  const twentyFourHoursLater = new Date(start.getTime() + MAX_SCHEDULE_DURATION_MS);
  const dayEnd = endOfCalendarDay(start);
  return twentyFourHoursLater.getTime() < dayEnd.getTime()
    ? twentyFourHoursLater
    : dayEnd;
}

function normalizeScheduleEnd(start, end) {
  const cappedMax = maxScheduleEnd(start);
  if (!end || end.getTime() > cappedMax.getTime()) return cappedMax;
  if (end.getTime() <= start.getTime()) return cappedMax;
  if (!isSameCalendarDay(start, end)) return cappedMax;
  return end;
}

function isValidScheduleWindow(start, end) {
  if (!start || !end || start >= end) return false;
  if (!isSameCalendarDay(start, end)) return false;
  return end.getTime() <= maxScheduleEnd(start).getTime();
}

/** @deprecated use isValidScheduleWindow */
function isValidScheduleDuration(start, end) {
  return isValidScheduleWindow(start, end);
}

/** @deprecated use normalizeScheduleEnd */
function ensureMinimumScheduleDuration(start, end) {
  return normalizeScheduleEnd(start, end);
}

/**
 * Derive operational status from the schedule time window.
 * UPCOMING → before start; ONGOING → within window; COMPLETED → after end.
 */
function resolveScheduleStatus(start, end, now = new Date()) {
  if (now < start) return "UPCOMING";
  if (now <= end) return "ONGOING";
  return "COMPLETED";
}

module.exports = {
  MAX_SCHEDULE_DURATION_MS,
  MAX_SCHEDULE_DURATION_HOURS,
  MIN_SCHEDULE_DURATION_MS: MAX_SCHEDULE_DURATION_MS,
  MIN_SCHEDULE_DURATION_HOURS: MAX_SCHEDULE_DURATION_HOURS,
  parseScheduleDate,
  isSameCalendarDay,
  endOfCalendarDay,
  maxScheduleEnd,
  normalizeScheduleEnd,
  isValidScheduleWindow,
  isValidScheduleDuration,
  ensureMinimumScheduleDuration,
  getScheduleDurationMs,
  resolveScheduleStatus,
};
