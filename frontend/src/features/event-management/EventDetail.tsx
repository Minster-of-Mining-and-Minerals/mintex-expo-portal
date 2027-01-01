"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import React, { useCallback, useState } from "react";
import { useGetEventByIdQuery } from "@/redux/api/eventApi";
import {
  useGetSchedulesQuery,
  useCreateScheduleMutation,
  useUpdateScheduleMutation,
  useDeleteScheduleMutation,
  useUpdateScheduleStatusMutation,
} from "@/redux/api/eventScheduleApi";
import { Calendar, Info, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useBreadcrumbTitleById, useBreadcrumbTitleEffect } from "@/hooks/useBreadcrumbTitleEffect";
import { Button } from "@/components/ui/button";
import { ScheduleFormModal } from "./ScheduleFormModal";
import { ScheduleCalendar, getInitialCalendarRange } from "./ScheduleCalendar";
import { ScheduleDetailModal } from "./ScheduleDetailModal";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import Link from "next/link";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { EventSchedule } from "@/redux/types/event";
import { findOverlappingSchedule } from "./scheduleCalendarUtils";
import { normalizeSchedulePayload } from "@/utils/datetime";

interface EventDetailProps {
  id: string;
}

export default function EventDetail({ id }: EventDetailProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<EventSchedule | null>(null);
  const [detailSchedule, setDetailSchedule] = useState<EventSchedule | null>(null);
  const [slotSelection, setSlotSelection] = useState<{ start: Date; end: Date } | null>(null);
  const [calendarRange, setCalendarRange] = useState(() => getInitialCalendarRange());

  const { data: event, isLoading: isEventLoading, isError: isEventError } = useGetEventByIdQuery(id);
  // Show the event title (not the id) in the header breadcrumb
  useBreadcrumbTitleEffect(event?.title, id);
  const { data: schedulesResponse, isLoading: isSchedulesLoading } = useGetSchedulesQuery({
    event_id: id,
    from_date: calendarRange.from.toISOString(),
    to_date: calendarRange.to.toISOString(),
    page: 1,
    limit: 500,
  });
  const schedules = schedulesResponse?.data ?? [];

  const [createSchedule, { isLoading: isCreating }] = useCreateScheduleMutation();
  const [updateSchedule, { isLoading: isUpdating }] = useUpdateScheduleMutation();
  const [deleteSchedule] = useDeleteScheduleMutation();
  const [updateStatus] = useUpdateScheduleStatusMutation();

  const closeFormModal = () => {
    setIsModalOpen(false);
    setSlotSelection(null);
  };

  const handleSelectEmptySlot = useCallback(
    (start: Date, end: Date) => {
      const occupied = findOverlappingSchedule(schedules, start, end);
      if (occupied) {
        setDetailSchedule(occupied);
        setIsDetailOpen(true);
        return;
      }
      setSelectedSchedule(null);
      setSlotSelection({ start, end });
      setIsModalOpen(true);
    },
    [schedules]
  );

  const handleSelectSchedule = useCallback((schedule: EventSchedule) => {
    setDetailSchedule(schedule);
    setIsDetailOpen(true);
  }, []);

  const handleManageParticipants = (scheduleId: string) => {
    router.push(`/admin/events/${id}/schedules/${scheduleId}`);
  };

  const handleEditSchedule = (schedule: EventSchedule) => {
    setSelectedSchedule(schedule);
    setSlotSelection(null);
    setIsModalOpen(true);
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (await confirmDialog({ title: "Delete this schedule?", description: "This cannot be undone.", confirmLabel: "Delete schedule", destructive: true })) {
      try {
        await deleteSchedule(scheduleId).unwrap();
        toast.success("Schedule deleted successfully");
      } catch (error: any) {
        toast.error(error?.data?.message || "Failed to delete schedule");
      }
    }
  };

  const handleUpdateStatus = async (scheduleId: string, status: string) => {
    try {
      await updateStatus({ id: scheduleId, status }).unwrap();
      toast.success("Schedule status updated");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update status");
    }
  };

  const handleSubmitSchedule = async (data: any) => {
    try {
      const payload = normalizeSchedulePayload(data);
      if (selectedSchedule) {
        await updateSchedule({ id: selectedSchedule.schedule_id, data: payload }).unwrap();
        toast.success("Schedule updated successfully");
      } else {
        if (slotSelection) {
          const occupied = findOverlappingSchedule(
            schedules,
            slotSelection.start,
            slotSelection.end
          );
          if (occupied) {
            toast.error("This time slot is already occupied.");
            setDetailSchedule(occupied);
            setIsDetailOpen(true);
            closeFormModal();
            return;
          }
        }

        const result = await createSchedule({ ...payload, event_id: id }).unwrap();
        const count = result?.broadcast?.registered_count;
        toast.success(
          count != null
            ? `Schedule created. Invitations are being sent to ${count} user(s).`
            : "Schedule created successfully"
        );
      }
      closeFormModal();
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to save schedule");
    }
  };

  if (isEventLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  if (isEventError || !event) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-red-600">Error</h2>
        <p className="text-slate-500">Failed to load event details.</p>
        <Button variant="link" onClick={() => router.push("/admin/events")}>
          Back to Events
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white p-6 rounded-lg border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/admin/events" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <ChevronLeft className="h-6 w-6 text-slate-500" />
            </Link>
            <div className="p-3 bg-slate-100 rounded-xl">
              <Calendar className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
                <Badge variant={event.is_active ? "default" : "secondary"}>
                  {event.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                Organized by: <span className="font-medium">{event.structure?.name}</span>
              </p>
            </div>
          </div>
        </div>

        {event.description && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-slate-500 uppercase mb-2 flex items-center">
              <Info className="h-4 w-4 mr-2" /> Description
            </h3>
            <p className="text-slate-700 leading-relaxed">{event.description}</p>
          </div>
        )}
      </div>

      <TableLayout
        title="Event Schedules"
        description="Click an empty calendar slot to create a same-day session (up to 24 hours, ending before midnight)."
      >
        <ScheduleCalendar
          schedules={schedules}
          isLoading={isSchedulesLoading}
          isEventInactive={event?.is_active === false}
          onSelectEmptySlot={handleSelectEmptySlot}
          onSelectSchedule={handleSelectSchedule}
          onRangeChange={(from, to) => setCalendarRange({ from, to })}
        />
      </TableLayout>

      <ScheduleFormModal
        isOpen={isModalOpen}
        onClose={closeFormModal}
        onSubmit={handleSubmitSchedule}
        initialData={selectedSchedule}
        slotSelection={slotSelection}
        loading={isCreating || isUpdating}
      />

      <ScheduleDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        schedule={detailSchedule}
        eventId={id}
        isEventInactive={event?.is_active === false}
        onEdit={handleEditSchedule}
        onDelete={handleDeleteSchedule}
        onUpdateStatus={handleUpdateStatus}
        onManageParticipants={handleManageParticipants}
      />
    </div>
  );
}
