"use strict";

/** Golden Monday portal session window in org local time (Africa/Addis_Ababa). */
const PORTAL_SESSION_WINDOW_START = "07:30";
const PORTAL_SESSION_WINDOW_END = "15:00";
const PORTAL_SESSION_DEFAULT_START = "09:00";
const PORTAL_SESSION_DEFAULT_DURATION_MINUTES = 90;

function parseTimeToMinutes(timeStr) {
  const match = String(timeStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function formatMinutesAsTime(totalMinutes) {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function addMinutesToTime(timeStr, minutesToAdd) {
  const base = parseTimeToMinutes(timeStr);
  if (base == null) return null;
  return formatMinutesAsTime(base + minutesToAdd);
}

function getDefaultPortalEndTime(
  startTime = PORTAL_SESSION_DEFAULT_START,
  durationMinutes = PORTAL_SESSION_DEFAULT_DURATION_MINUTES
) {
  const end = addMinutesToTime(startTime, durationMinutes);
  const windowEnd = parseTimeToMinutes(PORTAL_SESSION_WINDOW_END);
  const endMinutes = parseTimeToMinutes(end);
  if (endMinutes != null && windowEnd != null && endMinutes > windowEnd) {
    return PORTAL_SESSION_WINDOW_END;
  }
  return end || addMinutesToTime(PORTAL_SESSION_DEFAULT_START, durationMinutes);
}

function assertPortalSessionTimeWindow(startTime, endTime) {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  const windowStart = parseTimeToMinutes(PORTAL_SESSION_WINDOW_START);
  const windowEnd = parseTimeToMinutes(PORTAL_SESSION_WINDOW_END);

  if (startMinutes == null || endMinutes == null) {
    const err = new Error("Invalid session start or end time.");
    err.status = 400;
    throw err;
  }

  if (startMinutes < windowStart || endMinutes > windowEnd) {
    const err = new Error(
      `Session times must be between ${PORTAL_SESSION_WINDOW_START} and ${PORTAL_SESSION_WINDOW_END} (Ethiopian time).`
    );
    err.status = 400;
    throw err;
  }

  if (endMinutes <= startMinutes) {
    const err = new Error("End time must be after start time.");
    err.status = 400;
    throw err;
  }
}

module.exports = {
  PORTAL_SESSION_WINDOW_START,
  PORTAL_SESSION_WINDOW_END,
  PORTAL_SESSION_DEFAULT_START,
  PORTAL_SESSION_DEFAULT_DURATION_MINUTES,
  parseTimeToMinutes,
  formatMinutesAsTime,
  addMinutesToTime,
  getDefaultPortalEndTime,
  assertPortalSessionTimeWindow,
};
