import { addHours, format } from "date-fns";
import type { EventSchedule } from "@/redux/types/event";

export type CalendarScheduleEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: EventSchedule;
};

export function scheduleDisplayTitle(schedule: EventSchedule): string {
  return schedule.title?.trim() || "General Schedule";
}

export const MIN_SCHEDULE_DURATION_HOURS = 24;

export function normalizeScheduleSlot(start: Date, end: Date): { start: Date; end: Date } {
  const minEnd = addHours(start, MIN_SCHEDULE_DURATION_HOURS);
  return {
    start,
    end: end.getTime() < minEnd.getTime() ? minEnd : end,
  };
}

export function toDatetimeLocalValue(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function schedulesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart < bEnd && aEnd > bStart;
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
    dotClass: "bg-blue-500",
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
