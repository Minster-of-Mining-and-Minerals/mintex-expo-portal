export const PORTAL_SESSION_WINDOW_START = "07:30";
export const PORTAL_SESSION_WINDOW_END = "15:00";
export const PORTAL_SESSION_DEFAULT_START = "09:00";
export const PORTAL_SESSION_DEFAULT_DURATION_MINUTES = 90;

function parseTimeToMinutes(timeStr: string) {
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

function formatMinutesAsTime(totalMinutes: number) {
  const normalized = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function addMinutesToTime(timeStr: string, minutesToAdd: number) {
  const base = parseTimeToMinutes(timeStr);
  if (base == null) return "";
  return formatMinutesAsTime(base + minutesToAdd);
}

export function getDefaultPortalEndTime(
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

export const PORTAL_SESSION_DEFAULT_END = getDefaultPortalEndTime();
