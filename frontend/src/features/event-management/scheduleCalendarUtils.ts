import { addHours, endOfDay, isSameDay } from "date-fns";
import type { EventSchedule } from "@/redux/types/event";
import { schedulesOverlap } from "@/utils/datetime";

export type CalendarScheduleEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: EventSchedule;
};

export function scheduleDisplayTitle(schedule: EventSchedule): string {
  return schedule.topic?.trim() || schedule.title?.trim() || "General Schedule";
}

/** Max session length when it fits inside the start day (24h cap, same-day only). */
export const MAX_SCHEDULE_DURATION_HOURS = 24;

/** @deprecated use MAX_SCHEDULE_DURATION_HOURS */
export const MIN_SCHEDULE_DURATION_HOURS = MAX_SCHEDULE_DURATION_HOURS;

export function isSameCalendarDay(start: Date, end: Date): boolean {
  return isSameDay(start, end);
}

export function endOfCalendarDay(date: Date): Date {
  return endOfDay(date);
}

/** Latest allowed end: min(start + 24h, end of start day). */
export function maxScheduleEnd(start: Date): Date {
  const twentyFourHoursLater = addHours(start, MAX_SCHEDULE_DURATION_HOURS);
  const dayEnd = endOfDay(start);
  return twentyFourHoursLater.getTime() < dayEnd.getTime()
    ? twentyFourHoursLater
    : dayEnd;
}

export function normalizeScheduleSlot(start: Date, end: Date): { start: Date; end: Date } {
  const cappedMax = maxScheduleEnd(start);
  let normalizedEnd = end;

  if (!isSameCalendarDay(start, end) || end.getTime() > cappedMax.getTime()) {
    normalizedEnd = cappedMax;
  }
  if (normalizedEnd.getTime() <= start.getTime()) {
    normalizedEnd = cappedMax;
  }

  return { start, end: normalizedEnd };
}

export function isValidScheduleWindow(start: Date, end: Date): boolean {
  if (end.getTime() <= start.getTime()) return false;
  if (!isSameCalendarDay(start, end)) return false;
  return end.getTime() <= maxScheduleEnd(start).getTime();
}

export { schedulesOverlap } from "@/utils/datetime";

export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function findOverlappingSchedule(
  schedules: EventSchedule[],
  start: Date,
  end: Date,
  excludeId?: string
): EventSchedule | undefined {
  return schedules.find((s) => {
    if (excludeId && s.schedule_id === excludeId) return false;
    return schedulesOverlap(
      start,
      end,
      new Date(s.start_date),
      new Date(s.end_date)
    );
  });
}

export function mapSchedulesToCalendarEvents(
  schedules: EventSchedule[]
): CalendarScheduleEvent[] {
  return schedules.map((schedule) => ({
    id: schedule.schedule_id,
    title: scheduleDisplayTitle(schedule),
    start: new Date(schedule.start_date),
    end: new Date(schedule.end_date),
    resource: schedule,
  }));
}

export const SCHEDULE_STATUS_STYLES: Record<
  EventSchedule["status"],
  { label: string; eventClass: string; dotClass: string }
> = {
  UPCOMING: {
    label: "Upcoming",
    eventClass: "schedule-event-upcoming",
    dotClass: "bg-golden-500",
  },
  ONGOING: {
    label: "Ongoing",
    eventClass: "schedule-event-ongoing",
    dotClass: "bg-emerald-500",
  },
  COMPLETED: {
    label: "Completed",
    eventClass: "schedule-event-completed",
    dotClass: "bg-slate-400",
  },
  CANCELLED: {
    label: "Cancelled",
    eventClass: "schedule-event-cancelled",
    dotClass: "bg-red-500",
  },
};
