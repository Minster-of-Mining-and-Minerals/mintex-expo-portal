"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import React, { useState, useMemo } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { EventTable } from "./EventTable";
import { EventFormModal } from "./EventFormModal";
import { Plus } from "lucide-react";
import {
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useToggleEventStatusMutation,
} from "@/redux/api/eventApi";
import { Event, CreateEventPayload, UpdateEventPayload } from "@/redux/types/event";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";

export const EventManagement: React.FC = () => {
  const { user: currentUser, isLoading: authLoading, isLoaded } = useAuth();
  const { pageIndex, pageSize, handlePagination, queryParams } =
    usePaginatedTable();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const eventQueryArgs = useMemo(
    () => ({
      ...queryParams,
      structure_id: currentUser?.structure_id ?? undefined,
    }),
    [queryParams, currentUser?.structure_id]
  );

  const { data: eventsResponse, isLoading } = useGetEventsQuery(eventQueryArgs, {
    skip: authLoading || !isLoaded,
  });

  const events = eventsResponse?.data ?? [];
  const totalPages = eventsResponse?.meta?.totalPages ?? 1;
  const totalCount = eventsResponse?.meta?.total ?? 0;

  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();
  const [deleteEvent] = useDeleteEventMutation();
  const [toggleStatus] = useToggleEventStatusMutation();

  const handleCreate = () => {
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (await confirmDialog({ title: "Delete this event?", description: "The event is deactivated. Its records are kept.", confirmLabel: "Delete event", destructive: true })) {
      try {
        await deleteEvent(id).unwrap();
        toast.success("Event deleted successfully");
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        toast.error(err?.data?.message || "Failed to delete event");
      }
    }
  };

  const handleToggleStatus = async (id: string, isActive: boolean) => {
    try {
      await toggleStatus({ id, is_active: isActive }).unwrap();
      toast.success(`Event ${isActive ? "activated" : "deactivated"} successfully`);
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to update event status");
    }
  };

  const handleSubmit = async (data: CreateEventPayload | UpdateEventPayload) => {
    try {
      if (selectedEvent) {
        await updateEvent({ id: selectedEvent.event_id, data: data as UpdateEventPayload }).unwrap();
        toast.success("Event updated successfully");
      } else {
        await createEvent(data as CreateEventPayload).unwrap();
        toast.success("Event created successfully");
      }
      setIsModalOpen(false);
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to save event");
    }
  };

  return (
    <div className="space-y-4">
      <TableLayout
        title="Event Management"
        description={
          isLoading
            ? "Loading events…"
            : `${totalCount} event${totalCount === 1 ? "" : "s"} total`
        }
        actions={[
          {
            label: "Create Event",
            icon: <Plus className="h-4 w-4" />,
            onClick: handleCreate,
          },
        ]}
      >
        <EventTable
          data={events}
          totalPageCount={Math.max(1, totalPages)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleStatus={handleToggleStatus}
          currentIndex={pageIndex}
          tablePageSize={pageSize}
          handlePagination={handlePagination}
        />
      </TableLayout>

      <EventFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        initialData={selectedEvent}
        loading={isCreating || isUpdating}
      />
    </div>
  );
};
