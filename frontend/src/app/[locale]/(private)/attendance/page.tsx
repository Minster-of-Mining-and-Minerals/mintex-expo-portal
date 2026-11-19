"use client";

import React, { useState, useEffect } from "react";
import { useGetEventsQuery } from "@/redux/api/eventApi";
import { useGetSchedulesQuery } from "@/redux/api/eventScheduleApi";
import { ParticipantTable } from "@/features/event-management/ParticipantTable";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UsersRound, Calendar, Clock } from "lucide-react";
import { scheduleDisplayTitle } from "@/features/event-management/scheduleCalendarUtils";

export default function AttendancePage() {
  const { data: eventsResponse, isLoading: isEventsLoading } =
    useGetEventsQuery({
      page: 1,
      limit: 100,
    });

  const events = eventsResponse?.data ?? [];
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].event_id);
    }
  }, [events, selectedEventId]);

  const { data: schedulesResponse, isLoading: isSchedulesLoading } =
    useGetSchedulesQuery(
      {
        event_id: selectedEventId,
        page: 1,
        limit: 100,
      },
      { skip: !selectedEventId }
    );

  const schedules = schedulesResponse?.data ?? [];
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>("");

  useEffect(() => {
    if (schedules.length > 0) {
      setSelectedScheduleId(schedules[0].schedule_id);
    } else {
      setSelectedScheduleId("");
    }
  }, [schedules]);

  if (isEventsLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[500px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto py-6 space-y-6">
      {/* Filters Card */}
      <div className="bg-white p-5 rounded-xl border shadow-sm mx-6 space-y-4">
        <div className="flex items-center gap-3 border-b pb-4">
          <div className="p-2.5 bg-golden-classic/10 text-golden-classic rounded-lg">
            <UsersRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900 text-lg">
              Attendance & Check-in Management
            </h2>
            <p className="text-xs text-gray-500">
              Monitor session attendance, check-in logs, and attendee statuses
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-golden-classic" />
              Event
            </label>
            <Select
              value={selectedEventId}
              onValueChange={setSelectedEventId}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select an event" />
              </SelectTrigger>
              <SelectContent>
                {events.map((evt) => (
                  <SelectItem key={evt.event_id} value={evt.event_id}>
                    {evt.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-golden-classic" />
              Session / Schedule
            </label>
            <Select
              value={selectedScheduleId}
              onValueChange={setSelectedScheduleId}
              disabled={isSchedulesLoading || schedules.length === 0}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    isSchedulesLoading
                      ? "Loading sessions..."
                      : schedules.length === 0
                      ? "No sessions found"
                      : "Select a session"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {schedules.map((sch) => (
                  <SelectItem key={sch.schedule_id} value={sch.schedule_id}>
                    {scheduleDisplayTitle(sch)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Participant and Attendance Content */}
      <div className="px-6">
        {selectedScheduleId ? (
          <ParticipantTable scheduleId={selectedScheduleId} />
        ) : (
          <div className="p-12 text-center bg-white rounded-xl border text-gray-500">
            {events.length === 0
              ? "No events found. Please create an event first."
              : schedules.length === 0
              ? "No schedules found for the selected event. Please create a schedule first."
              : "Please select a session above to view its attendance details."}
          </div>
        )}
      </div>
    </div>
  );
}

