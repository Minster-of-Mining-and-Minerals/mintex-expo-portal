"use strict";

/** Minimum schedule window: 24 hours. */
const MIN_SCHEDULE_DURATION_MS = 24 * 60 * 60 * 1000;

function parseScheduleDate(value) {
  if (value == null || value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getScheduleDurationMs(start, end) {
  return end.getTime() - start.getTime();
}

function ensureMinimumScheduleDuration(start, end) {
  const minEnd = new Date(start.getTime() + MIN_SCHEDULE_DURATION_MS);
  return end.getTime() < minEnd.getTime() ? minEnd : end;
}

function isValidScheduleDuration(start, end) {
  return getScheduleDurationMs(start, end) >= MIN_SCHEDULE_DURATION_MS;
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
  MIN_SCHEDULE_DURATION_MS,
  MIN_SCHEDULE_DURATION_HOURS: 24,
  parseScheduleDate,
  ensureMinimumScheduleDuration,
  isValidScheduleDuration,
  resolveScheduleStatus,
};
