import React from "react";
import { Badge } from "@/components/ui/badge";
import type { EventSchedule } from "@/redux/types/event";
import { SCHEDULE_STATUS_STYLES } from "./scheduleCalendarUtils";

export function ScheduleStatusBadge({ status }: { status: EventSchedule["status"] }) {
  switch (status) {
    case "UPCOMING":
      return <Badge variant="neutral">Upcoming</Badge>;
    case "ONGOING":
      return (
        <Badge variant="info">Ongoing</Badge>
      );
    case "COMPLETED":
      return <Badge variant="success">Completed</Badge>;
    case "CANCELLED":
      return <Badge variant="danger">Cancelled</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function ScheduleClosureBadge({
  closureStatus,
}: {
  closureStatus?: EventSchedule["closure_status"];
}) {
  switch (closureStatus) {
    case "CLOSED":
      return <Badge variant="neutral" className="ml-1">Session closed</Badge>;
    case "PENDING_CLOSURE":
      return (
        <Badge variant="warning" className="ml-1">
          Pending closure
        </Badge>
      );
    default:
      return null;
  }
}

export function isScheduleInactive(schedule: EventSchedule): boolean {
  return schedule.status === "COMPLETED" || schedule.status === "CANCELLED";
}

export function ScheduleStatusLegend() {
  const legendClass: Record<EventSchedule["status"], string> = {
    UPCOMING: "schedule-status-legend-item--upcoming",
    ONGOING: "schedule-status-legend-item--ongoing",
    COMPLETED: "schedule-status-legend-item--completed",
    CANCELLED: "schedule-status-legend-item--cancelled",
  };

  return (
    <div className="schedule-status-legend">
      {(Object.keys(SCHEDULE_STATUS_STYLES) as EventSchedule["status"][]).map(
        (status) => (
          <span
            key={status}
            className={`schedule-status-legend-item ${legendClass[status]}`}
          >
            <span
              className={`schedule-status-legend-dot ${SCHEDULE_STATUS_STYLES[status].dotClass}`}
            />
            {SCHEDULE_STATUS_STYLES[status].label}
          </span>
        )
      )}
    </div>
  );
}
