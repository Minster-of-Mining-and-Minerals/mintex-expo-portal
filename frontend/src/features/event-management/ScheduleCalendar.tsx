"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  dateFnsLocalizer,
  type EventProps,
  type SlotInfo,
  type View,
} from "react-big-calendar";
import {
  format,
  parse,
  startOfWeek,
  getDay,
  startOfMonth,
  endOfMonth,
  startOfWeek as dfStartOfWeek,
  endOfWeek,
  addMonths,
  addHours,
  isSameDay,
  isToday,
  isWeekend,
  differenceInMinutes,
} from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "./schedule-calendar.css";

import type { EventSchedule } from "@/redux/types/event";
import {
  type CalendarScheduleEvent,
  findOverlappingSchedule,
  mapSchedulesToCalendarEvents,
  normalizeScheduleSlot,
  maxScheduleEnd,
  scheduleDisplayTitle,
  MAX_SCHEDULE_DURATION_HOURS,
  SCHEDULE_STATUS_STYLES,
} from "./scheduleCalendarUtils";
import { ScheduleStatusLegend } from "./scheduleUiUtils";
import { Skeleton } from "@/components/ui/skeleton";

const locales = { "en-US": enUS };

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface ScheduleCalendarProps {
  schedules: EventSchedule[];
  isLoading?: boolean;
  isEventInactive?: boolean;
  onSelectEmptySlot: (start: Date, end: Date) => void;
  onSelectSchedule: (schedule: EventSchedule) => void;
  onRangeChange?: (from: Date, to: Date) => void;
}

function ScheduleEventContent({ event }: EventProps<CalendarScheduleEvent>) {
  const schedule = event.resource;
  const style = SCHEDULE_STATUS_STYLES[schedule.status];
  const closure =
    schedule.closure_status === "PENDING_CLOSURE" ? " · Closure pending" : "";

  return (
    <div className={`schedule-event-chip ${style.eventClass}`}>
      <span className="schedule-event-chip-title font-semibold">{event.title}</span>
      <span className="schedule-event-chip-meta opacity-80">
        {style.label}
        {closure}
      </span>
    </div>
  );
}

export const ScheduleCalendar: React.FC<ScheduleCalendarProps> = ({
  schedules,
  isLoading,
  isEventInactive,
  onSelectEmptySlot,
  onSelectSchedule,
  onRangeChange,
}) => {
  const [view, setView] = useState<View>("month");
  const [date, setDate] = useState(new Date());

  const events = useMemo(
    () => mapSchedulesToCalendarEvents(schedules),
    [schedules]
  );

  const handleRangeChange = (range: Date[] | { start: Date; end: Date }) => {
    if (!onRangeChange) return;
    if (Array.isArray(range)) {
      onRangeChange(range[0], range[range.length - 1]);
      return;
    }
    onRangeChange(range.start, range.end);
  };

  const handleSelectSlot = (slotInfo: SlotInfo) => {
    if (isEventInactive) return;

    let { start, end } = slotInfo;

    // Month view: 9:00 AM start, end capped at same day (max 24h).
    if (
      view === "month" &&
      !isSameDay(start, end) &&
      differenceInMinutes(end, start) >= 24 * 60 - 1
    ) {
      start = addHours(start, 9);
      end = maxScheduleEnd(start);
    } else {
      ({ start, end } = normalizeScheduleSlot(start, end));
    }

    const occupied = findOverlappingSchedule(schedules, start, end);
    if (occupied) {
      onSelectSchedule(occupied);
      return;
    }

    onSelectEmptySlot(start, end);
  };

  const handleSelectEvent = (event: CalendarScheduleEvent) => {
    onSelectSchedule(event.resource);
  };

  if (isLoading) {
    return <Skeleton className="h-[520px] w-full rounded-xl" />;
  }

  return (
    <div className="space-y-3 schedule-calendar-wrapper">
      <ScheduleStatusLegend />
      <div className="schedule-calendar-panel rounded-xl p-2 sm:p-4 overflow-x-auto">
        <Calendar<CalendarScheduleEvent>
          localizer={localizer}
          events={events}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          views={["month", "week", "day"]}
          defaultView="month"
          selectable={!isEventInactive}
          popup
          step={30}
          timeslots={2}
          onSelectSlot={handleSelectSlot}
          onSelectEvent={handleSelectEvent}
          onRangeChange={handleRangeChange}
          components={{ event: ScheduleEventContent }}
          dayPropGetter={(dayDate) => {
            const classes: string[] = [];
            if (isToday(dayDate)) classes.push("schedule-today");
            else if (isWeekend(dayDate)) classes.push("schedule-weekend");
            return { className: classes.join(" ") };
          }}
          slotPropGetter={(date) => ({
            className: isToday(date) ? "schedule-slot-today" : undefined,
          })}
          eventPropGetter={(event) => ({
            className: SCHEDULE_STATUS_STYLES[event.resource.status].eventClass,
          })}
          tooltipAccessor={(event) =>
            `${scheduleDisplayTitle(event.resource)} — ${SCHEDULE_STATUS_STYLES[event.resource.status].label}`
          }
          messages={{
            today: "Today",
            previous: "Back",
            next: "Next",
            month: "Month",
            week: "Week",
            day: "Day",
          }}
          style={{ minHeight: 520 }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Click an empty slot to create a session for that day (up to {MAX_SCHEDULE_DURATION_HOURS}{" "}
        hours, always ending before midnight). Click an existing session for details.
      </p>
    </div>
  );
};

export function getInitialCalendarRange(reference = new Date()) {
  const monthStart = startOfMonth(reference);
  const monthEnd = endOfMonth(reference);
  const from = dfStartOfWeek(monthStart);
  const to = endOfWeek(monthEnd);
  return { from, to: addMonths(to, 0) };
}
