"use client";

import React from "react";
import { useGetScheduleByIdQuery, useUpdateSchedulePublicationMutation } from "@/redux/api/eventScheduleApi";
import { useGetEventByIdQuery } from "@/redux/api/eventApi";
import { Calendar, ChevronLeft, Link2, Clock, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useBreadcrumbTitleById, useBreadcrumbTitleEffect } from "@/hooks/useBreadcrumbTitleEffect";
import { Button } from "@/components/ui/button";
import { ParticipantTable } from "./ParticipantTable";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import { SessionClosureSection } from "./SessionClosureSection";
import { scheduleDisplayTitle } from "./scheduleCalendarUtils";
import { usePermissions } from "@/hooks/usePermissions";
import "@/redux/api/sessionClosureApi";

interface ScheduleDetailProps {
  eventId: string;
  scheduleId: string;
}

export default function ScheduleDetail({ eventId, scheduleId }: ScheduleDetailProps) {
  const router = useRouter();
  const { can } = usePermissions();
  const canManagePublication = can("PORTAL_SETTINGS:UPDATE");
  
  const { data: schedule, isLoading: isScheduleLoading, isError: isScheduleError } = useGetScheduleByIdQuery(scheduleId);
  const { data: event, isLoading: isEventLoading } = useGetEventByIdQuery(eventId);
  // Show the event and session names (not ids) in the header breadcrumb
  useBreadcrumbTitleById(eventId, event?.title);
  useBreadcrumbTitleEffect(schedule?.title || undefined, scheduleId);
  const [updatePublication, { isLoading: updatingPublication }] =
    useUpdateSchedulePublicationMutation();

  const publicationStatus = schedule?.publication_status || "PUBLISHED";
  const isPublished = publicationStatus === "PUBLISHED";

  const onTogglePublication = async () => {
    try {
      await updatePublication({
        id: scheduleId,
        publication_status: isPublished ? "DRAFT" : "PUBLISHED",
      }).unwrap();
      toast.success(
        isPublished
          ? "Session hidden from browse-events"
          : "Session published to browse-events"
      );
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not update publication status";
      toast.error(message);
    }
  };

  if (isScheduleLoading || isEventLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  if (isScheduleError || !schedule) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-red-600">Error</h2>
        <p className="text-slate-500">Failed to load schedule details.</p>
        <Button variant="link" onClick={() => router.push(`/admin/events/${eventId}`)}>
          Back to Event
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-lg border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href={`/admin/events/${eventId}`} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <ChevronLeft className="h-6 w-6 text-slate-500" />
            </Link>
            <div className="p-3 bg-indigo-50 rounded-xl">
              <Clock className="h-8 w-8 text-indigo-600" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">
                  {scheduleDisplayTitle(schedule)}
                </h1>
                <Badge variant={
                  schedule.status === "UPCOMING" ? "secondary" : 
                  schedule.status === "ONGOING" ? "default" : "outline"
                }>
                  {schedule.status}
                </Badge>
                {schedule.closure_status === "CLOSED" && (
                  <Badge variant="outline">Session closed</Badge>
                )}
                {schedule.closure_status === "PENDING_CLOSURE" && (
                  <Badge variant="outline" className="border-amber-500 text-amber-700">
                    Pending closure
                  </Badge>
                )}
                <Badge variant={isPublished ? "default" : "secondary"}>
                  {isPublished ? "On browse-events" : "Hidden from browse-events"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                Part of: <span className="font-medium text-slate-700">{event?.title}</span>
              </p>
            </div>
          </div>
          {canManagePublication && (
            <div className="flex justify-end border-t pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={updatingPublication}
                onClick={onTogglePublication}
              >
                {isPublished ? (
                  <>
                    <EyeOff className="mr-2 h-4 w-4" />
                    Hide from browse-events
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    Publish to browse-events
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
          <div className="flex items-center text-sm text-slate-600 md:col-span-2">
            <span className="font-medium mr-2">Presenter:</span>
            {schedule.presenter}
          </div>
          <div className="flex items-center text-sm text-slate-600">
            <Calendar className="h-4 w-4 mr-2 text-indigo-500" />
            <span className="font-medium mr-2">Time:</span>
            {format(new Date(schedule.start_date), "PPP p")} - {format(new Date(schedule.end_date), "p")}
          </div>
          <div className="flex items-center text-sm text-slate-600 min-w-0">
            <Link2 className="h-4 w-4 mr-2 shrink-0 text-indigo-500" />
            <span className="font-medium mr-2 shrink-0">Session Link:</span>
            {schedule.session_link ? (
              <a
                href={schedule.session_link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline truncate"
              >
                {schedule.session_link}
              </a>
            ) : (
              <span>No session link specified</span>
            )}
          </div>
        </div>
      </div>

      <SessionClosureSection scheduleId={scheduleId} />

      {/* Participants Management Section */}
      <ParticipantTable
        scheduleId={scheduleId}
      />
    </div>
  );
}
