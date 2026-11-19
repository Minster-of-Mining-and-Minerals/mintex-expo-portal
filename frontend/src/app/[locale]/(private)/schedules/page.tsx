"use client";

import React, { useState, useEffect } from "react";
import { useGetEventsQuery } from "@/redux/api/eventApi";
import EventDetail from "@/features/event-management/EventDetail";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, Clock } from "lucide-react";

export default function SchedulesPage() {
  const { data: eventsResponse, isLoading } = useGetEventsQuery({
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

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[500px] w-full rounded-xl" />
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border m-6">
        <Clock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-gray-800">No Events Found</h2>
        <p className="text-gray-500 mt-1">
          Create an event in the Events section first to configure its schedules.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto py-6 space-y-6">
      {/* Event Selector Header */}
      <div className="bg-white p-4 rounded-xl border shadow-sm mx-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-golden-classic/10 text-golden-classic rounded-lg">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900 text-lg">Event Schedules</h2>
            <p className="text-xs text-gray-500">
              Select an event to view and manage its sessions and calendar
            </p>
          </div>
        </div>

        <div className="w-full sm:w-72">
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
      </div>

      {selectedEventId && <EventDetail id={selectedEventId} />}
    </div>
  );
}

