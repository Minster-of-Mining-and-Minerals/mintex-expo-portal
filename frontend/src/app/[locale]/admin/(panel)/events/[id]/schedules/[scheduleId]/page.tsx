"use client";

import React from "react";
import { useParams } from "next/navigation";
import ScheduleDetail from "@/features/event-management/ScheduleDetail";

export default function ScheduleDetailPage() {
  const { id, scheduleId } = useParams<{ id: string; scheduleId: string }>();

  return (
    <div className="w-full">
      <ScheduleDetail eventId={id} scheduleId={scheduleId} />
    </div>
  );
}
