"use client";

import React, { useState } from "react";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { useGetEventByIdQuery } from "@/redux/api/eventApi";
import {
  useGetSchedulesQuery,
  useCreateScheduleMutation,
  useUpdateScheduleMutation,
  useDeleteScheduleMutation,
  useUpdateScheduleStatusMutation
} from "@/redux/api/eventScheduleApi";
import { Calendar, Info, Plus, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ScheduleTable } from "./ScheduleTable";
import { ScheduleFormModal } from "./ScheduleFormModal";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import Link from "next/link";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ActionButton } from "@/types/tableLayout";
import { EventSchedule } from "@/redux/types/event";

interface EventDetailProps {
  id: string;
}

export default function EventDetail({ id }: EventDetailProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<EventSchedule | null>(null);
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([id]);

  const { data: event, isLoading: isEventLoading, isError: isEventError } = useGetEventByIdQuery(id);
  const { data: schedulesResponse } = useGetSchedulesQuery({ event_id: id, ...queryParams });
  const schedules = schedulesResponse?.data ?? [];
  const totalPages = schedulesResponse?.meta?.totalPages ?? 1;

  const [createSchedule, { isLoading: isCreating }] = useCreateScheduleMutation();
  const [updateSchedule, { isLoading: isUpdating }] = useUpdateScheduleMutation();
  const [deleteSchedule] = useDeleteScheduleMutation();
  const [updateStatus] = useUpdateScheduleStatusMutation();

  const handleAddSchedule = () => {
    setSelectedSchedule(null);
    setIsModalOpen(true);
  };

  const handleManageParticipants = (scheduleId: string) => {
    router.push(`/events/${id}/schedules/${scheduleId}`);
  };

  const handleEditSchedule = (schedule: EventSchedule) => {
    setSelectedSchedule(schedule);
    setIsModalOpen(true);
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (window.confirm("Are you sure you want to delete this schedule?")) {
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
      if (selectedSchedule) {
        await updateSchedule({ id: selectedSchedule.schedule_id, data }).unwrap();
        toast.success("Schedule updated successfully");
      } else {
        const result = await createSchedule({ ...data, event_id: id }).unwrap();
        const count = result?.broadcast?.registered_count;
        toast.success(
          count != null
            ? `Schedule created. Invitations are being sent to ${count} user(s).`
            : "Schedule created successfully"
        );
      }
      setIsModalOpen(false);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to save schedule");
    }
  };

  const actions: ActionButton[] = [
    {
      label: "Add Schedule",
      icon: <Plus className="h-4 w-4" />,
      variant: "default",
      onClick: handleAddSchedule,
      disabled: event?.is_active === false,
    },
  ];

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
        <p className="text-gray-500">Failed to load event details.</p>
        <Button variant="link" onClick={() => router.push("/events")}>
          Back to Events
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
            <Link href="/events" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ChevronLeft className="h-6 w-6 text-gray-500" />
            </Link>
            <div className="p-3 bg-blue-50 rounded-xl">
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
                <Badge variant={event.is_active ? "default" : "secondary"}>
                  {event.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-sm text-gray-500">
                Organized by: <span className="font-medium">{event.structure?.name}</span>
              </p>
            </div>
          </div>
        </div>

        {event.description && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
              <Info className="h-4 w-4 mr-2" /> Description
            </h3>
            <p className="text-gray-700 leading-relaxed">{event.description}</p>
          </div>
        )}
      </div>

      <TableLayout
        title="Event Schedules"
        description="Manage session times and links for this event."
        actions={actions}
      >
        <ScheduleTable
          data={schedules}
          totalPageCount={Math.max(1, totalPages)}
          eventId={id}
          isEventInactive={event?.is_active === false}
          onEdit={handleEditSchedule}
          onDelete={handleDeleteSchedule}
          onUpdateStatus={handleUpdateStatus}
          onManageParticipants={handleManageParticipants}
          currentIndex={pageIndex}
          tablePageSize={pageSize}
          handlePagination={handlePagination}
        />
      </TableLayout>

      <ScheduleFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitSchedule}
        initialData={selectedSchedule}
        loading={isCreating || isUpdating}
      />
    </div>
  );
}
