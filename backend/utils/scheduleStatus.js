"use strict";

const {
  parseUtcIso,
  nowUtc,
  isSameCalendarDayInZone,
  endOfCalendarDayInZone,
  getAppTimeZone,
} = require("./datetime");

/** Maximum session length when it fits inside the start day. */
const MAX_SCHEDULE_DURATION_MS = 24 * 60 * 60 * 1000;
const MAX_SCHEDULE_DURATION_HOURS = 24;

function parseScheduleDate(value) {
  return parseUtcIso(value);
}

function isSameCalendarDay(start, end) {
  return isSameCalendarDayInZone(start, end, getAppTimeZone());
}

function endOfCalendarDay(date) {
  return endOfCalendarDayInZone(date, getAppTimeZone());
}

function getScheduleDurationMs(start, end) {
  return end.getTime() - start.getTime();
}

function maxScheduleEnd(start) {
  const twentyFourHoursLater = new Date(
    start.getTime() + MAX_SCHEDULE_DURATION_MS
  );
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

function isValidScheduleDuration(start, end) {
  return isValidScheduleWindow(start, end);
}

function ensureMinimumScheduleDuration(start, end) {
  return normalizeScheduleEnd(start, end);
}

function resolveScheduleStatus(start, end, now = nowUtc()) {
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
