"use client";

import React, { useState, useCallback } from "react";
import { TableLayout } from "@/features/template/component/TableLayout";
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
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

export const EventManagement: React.FC = () => {
  const { user: currentUser } = useAuth();
  const searchParams = useSearchParams();
  const search = searchParams.get("search") || "";
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const { data: events = [], isLoading, isFetching } = useGetEventsQuery({
    search,
    structure_id: currentUser?.structure?.structure_id,
  });

  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();
  const [deleteEvent] = useDeleteEventMutation();
  const [toggleStatus] = useToggleEventStatusMutation();

  const handlePagination = useCallback((index: number, size: number) => {
    setCurrentIndex(index);
    setPageSize(size);
  }, []);

  const handleCreate = () => {
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this event?")) {
      try {
        await deleteEvent(id).unwrap();
        toast.success("Event deleted successfully");
      } catch (error: any) {
        toast.error(error?.data?.message || "Failed to delete event");
      }
    }
  };

  const handleToggleStatus = async (id: string, isActive: boolean) => {
    try {
      await toggleStatus({ id, is_active: isActive }).unwrap();
      toast.success(`Event ${isActive ? "activated" : "deactivated"} successfully`);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update event status");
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
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to save event");
    }
  };

  return (
    <div className="space-y-4">
      <TableLayout
        title="Event Management"
        description="Manage system-wide events and their configurations."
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
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleStatus={handleToggleStatus}
          currentIndex={currentIndex}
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
