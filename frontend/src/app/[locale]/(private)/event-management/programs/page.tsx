"use strict";
"use client";

import { confirmDialog } from "@/components/common/confirm-dialog";
import React, { useState, useEffect } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetAdminEventsQuery,
  useGetAdminProgramsQuery,
  useCreateAdminProgramMutation,
  useUpdateAdminProgramMutation,
  useDeleteAdminProgramMutation,
  useGetProgramCategoriesQuery,
  useGetEventVenuesQuery,
  useGetAdminSpeakersQuery,
  useCheckProgramConflictsMutation,
} from "@/redux/api/eventManagementApi";
import type {
  EventProgramItem,
  EventEditionItem,
  EventDayItem,
  ProgramCategoryItem,
  EventVenueItem,
  SpeakerItem,
} from "@/redux/types/eventManagement";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Plus,
  Edit,
  Trash2,
  Clock,
  MapPin,
  Mic,
  AlertTriangle,
  CheckCircle,
  Building2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminDailyProgramsPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [selectedDayId, setSelectedDayId] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<EventProgramItem | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    event_day_id: "",
    category_id: "",
    venue_id: "",
    start_time: "09:00",
    end_time: "10:30",
    stage_or_area: "",
    responsible_organizer: "",
    short_description: "",
    detailed_description: "",
    publication_status: "PUBLISHED",
    selectedSpeakerIds: [] as string[],
    force_override: false,
    conflict_override_notes: "",
  });

  const [conflictWarning, setConflictWarning] = useState<any[]>([]);

  // Queries
  const { data: eventsResp } = useGetAdminEventsQuery();
  const events = eventsResp?.data || [];

  // Auto-select first event
  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].event_id);
    }
  }, [events, selectedEventId]);

  const activeEvent = events.find((e) => e.event_id === selectedEventId);
  const eventDays: EventDayItem[] = activeEvent?.days || [];

  const { data: categoriesResp } = useGetProgramCategoriesQuery();
  const categories = categoriesResp?.data || [];

  const { data: venuesResp } = useGetEventVenuesQuery(
    { event_id: selectedEventId || undefined },
    { skip: !selectedEventId }
  );
  const venues = venuesResp?.data || [];

  const { data: speakersResp } = useGetAdminSpeakersQuery();
  const speakers = speakersResp?.data || [];

  const { data: programsResp, isLoading } = useGetAdminProgramsQuery(
    {
      event_id: selectedEventId || undefined,
      event_day_id: selectedDayId !== "ALL" ? selectedDayId : undefined,
      category_id: categoryFilter !== "ALL" ? categoryFilter : undefined,
      search: search || undefined,
      page,
      limit: pageSize,
    },
    { skip: !selectedEventId }
  );

  const programs = programsResp?.data || [];
  const totalPages = programsResp?.meta?.totalPages || 1;

  const [createProgram, { isLoading: isCreating }] = useCreateAdminProgramMutation();
  const [updateProgram, { isLoading: isUpdating }] = useUpdateAdminProgramMutation();
  const [deleteProgram] = useDeleteAdminProgramMutation();
  const [checkConflicts] = useCheckProgramConflictsMutation();

  const handleOpenCreate = () => {
    setEditingProgram(null);
    setConflictWarning([]);
    setFormData({
      title: "",
      event_day_id: eventDays.length > 0 ? eventDays[0].id : "",
      category_id: categories.length > 0 ? categories[0].id : "",
      venue_id: venues.length > 0 ? venues[0].id : "",
      start_time: "09:00",
      end_time: "10:30",
      stage_or_area: "",
      responsible_organizer: "",
      short_description: "",
      detailed_description: "",
      publication_status: "PUBLISHED",
      selectedSpeakerIds: [],
      force_override: false,
      conflict_override_notes: "",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prog: EventProgramItem) => {
    setEditingProgram(prog);
    setConflictWarning([]);
    setFormData({
      title: prog.title,
      event_day_id: prog.event_day_id,
      category_id: prog.category_id || "",
      venue_id: prog.venue_id || "",
      start_time: prog.start_time,
      end_time: prog.end_time,
      stage_or_area: prog.stage_or_area || "",
      responsible_organizer: prog.responsible_organizer || "",
      short_description: prog.short_description || "",
      detailed_description: prog.detailed_description || "",
      publication_status: prog.publication_status,
      selectedSpeakerIds: prog.speakers ? prog.speakers.map((s) => s.id) : [],
      force_override: !!prog.conflict_override_notes,
      conflict_override_notes: prog.conflict_override_notes || "",
    });
    setIsModalOpen(true);
  };

  const handleRunConflictCheck = async () => {
    if (!selectedEventId || !formData.event_day_id || !formData.start_time || !formData.end_time) {
      toast.error("Please specify day and start/end times to check conflicts");
      return;
    }
    try {
      const res = await checkConflicts({
        programId: editingProgram?.id,
        eventId: selectedEventId,
        eventDayId: formData.event_day_id,
        venueId: formData.venue_id || undefined,
        startTime: formData.start_time,
        endTime: formData.end_time,
        speakerIds: formData.selectedSpeakerIds,
      }).unwrap();

      if (res.conflicts && res.conflicts.length > 0) {
        setConflictWarning(res.conflicts);
        toast.warning(`${res.conflicts.length} scheduling conflict(s) detected!`);
      } else {
        setConflictWarning([]);
        toast.success("No scheduling conflicts detected for this slot & speakers!");
      }
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to check conflicts");
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.event_day_id || !formData.start_time || !formData.end_time) {
      toast.error("Please fill in Title, Event Day, and Start/End time");
      return;
    }

    try {
      const payload = {
        event_id: selectedEventId,
        event_day_id: formData.event_day_id,
        category_id: formData.category_id || null,
        venue_id: formData.venue_id || null,
        title: formData.title,
        short_description: formData.short_description,
        detailed_description: formData.detailed_description,
        start_time: formData.start_time,
        end_time: formData.end_time,
        stage_or_area: formData.stage_or_area,
        responsible_organizer: formData.responsible_organizer,
        publication_status: formData.publication_status,
        speaker_ids: formData.selectedSpeakerIds,
        force_override: formData.force_override,
        conflict_override_notes: formData.conflict_override_notes,
      };

      if (editingProgram) {
        await updateProgram({ id: editingProgram.id, data: payload }).unwrap();
        toast.success("Program session updated successfully");
      } else {
        await createProgram(payload).unwrap();
        toast.success("Program session created successfully");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      if (err?.status === 409 && err?.data?.conflicts) {
        setConflictWarning(err.data.conflicts);
        toast.error("Scheduling conflicts detected. Check conflicts and confirm override if intended.");
      } else {
        toast.error(err?.data?.message || "Failed to save program");
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (await confirmDialog({ title: "Delete this program session?", description: "This cannot be undone.", confirmLabel: "Delete session", destructive: true })) {
      try {
        await deleteProgram(id).unwrap();
        toast.success("Program session deleted");
      } catch (err: any) {
        toast.error(err?.data?.message || "Failed to delete program");
      }
    }
  };

  const columns: ColumnDef<EventProgramItem, any>[] = [
    {
      accessorKey: "time",
      header: "Schedule & Day",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="text-xs space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-golden-deep" />
              {item.start_time} – {item.end_time}
            </div>
            <div className="text-slate-500 font-medium">
              {item.day?.title || `Day ${item.day?.day_number || "—"}`}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Session Title & Category",
      cell: ({ row }) => {
        const item = row.original;
        const cat = item.category;
        return (
          <div className="space-y-1 max-w-md">
            <div className="font-bold text-slate-900 leading-snug">{item.title}</div>
            <div className="flex items-center gap-2">
              {cat && (
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color_code || "#94A3B8" }}
                    aria-hidden="true"
                  />
                  {cat.name}
                </span>
              )}
              {item.conflict_override_notes && (
                <Badge variant="outline" className="border-amber-400 text-amber-700 bg-amber-50 text-xs">
                  Conflict Overridden
                </Badge>
              )}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "venue",
      header: "Venue / Stage",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="text-xs text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            {item.venue?.name || item.stage_or_area || "General Hall"}
          </div>
        );
      },
    },
    {
      accessorKey: "speakers",
      header: "Assigned Speakers",
      cell: ({ row }) => {
        const speakers = row.original.speakers || [];
        if (speakers.length === 0) {
          return <span className="text-xs text-slate-500 italic">None assigned</span>;
        }
        return (
          <div className="flex flex-wrap gap-1 max-w-xs">
            {speakers.map((spk) => (
              <span
                key={spk.id}
                className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-medium border flex items-center gap-1"
              >
                <Mic className="w-3 h-3 text-golden-deep" />
                {spk.name}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Publication",
      cell: ({ row }) => {
        const status = row.original.publication_status;
        return (
          <Badge
            variant={
              status === "PUBLISHED"
                ? "success"
                : status === "DRAFT"
                ? "neutral"
                : "danger"
            }
          >
            {status}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs hover:border-slate-400 hover:text-primary"
              onClick={() => handleOpenEdit(item)}
            >
              <Edit className="w-3.5 h-3.5 mr-1" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-red-600 hover:bg-red-50"
              onClick={() => handleDelete(item.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="w-full space-y-4">
      {/* Event Selector & Day Filters Bar */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4 text-slate-900 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Selected Event Edition</div>
            <div className="text-lg font-semibold text-slate-900 mt-0.5">
              {activeEvent?.title || "Select an Event"}
            </div>
          </div>
          <div className="w-full sm:w-72">
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger className="w-full" aria-label="Event edition">
                <SelectValue placeholder="Choose Event Edition..." />
              </SelectTrigger>
              <SelectContent>
                {events.map((e) => (
                  <SelectItem key={e.event_id} value={e.event_id}>
                    {e.title} ({e.edition || "2026"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Day Tabs */}
        {eventDays.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            <button
              onClick={() => setSelectedDayId("ALL")}
              className={`h-8 px-3 rounded-md text-sm font-medium transition-colors ${
                selectedDayId === "ALL"
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Days ({eventDays.length})
            </button>
            {eventDays.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDayId(d.id)}
                className={`h-8 px-3 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  selectedDayId === d.id
                    ? "bg-primary text-primary-foreground"
                    : "border border-input bg-card text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Calendar className="w-3 h-3" />
                Day {d.day_number}: {d.date}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Table Layout */}
      <TableLayout
        title="Daily Event Programs & Sessions"
        description="Schedule keynote speeches, ministerial roundtables, B2B deal-making, and technical workshops across halls."
        actions={[
          {
            label: "Add Program Session",
            icon: <Plus className="w-4 h-4 mr-1" />,
            onClick: handleOpenCreate,
            disabled: !selectedEventId,
          },
        ]}
      >
        <div className="w-full">
          <DataTable
            columns={columns}
            data={programs}
            isLoading={isLoading}
            totalPageCount={totalPages}
            handlePagination={(newIdx: number, newSize?: number) => {
              setPage(newIdx + 1);
              if (newSize) setPageSize(newSize);
            }}
            tablePageSize={pageSize}
            currentIndex={page - 1}
          />
        </div>
      </TableLayout>

      {/* Add / Edit Program Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-golden-deep" />
              {editingProgram ? "Edit Program Session" : "Schedule New Program Session"}
            </DialogTitle>
          </DialogHeader>

          {/* Conflict Warning Alert Box */}
          {conflictWarning.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-xs space-y-2">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Scheduling Conflicts Detected ({conflictWarning.length}):
              </div>
              <ul className="list-disc pl-5 space-y-1 text-amber-800">
                {conflictWarning.map((c, i) => (
                  <li key={i}>{c.message}</li>
                ))}
              </ul>
              <div className="pt-2 border-t border-amber-200 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="override"
                  checked={formData.force_override}
                  onChange={(e) => setFormData({ ...formData, force_override: e.target.checked })}
                  className="rounded text-golden-deep"
                />
                <label htmlFor="override" className="font-semibold text-amber-900 cursor-pointer">
                  I understand the conflict; override and save anyway
                </label>
              </div>
              {formData.force_override && (
                <Input
                  className="mt-1 text-xs"
                  placeholder="Reason for overriding conflict..."
                  value={formData.conflict_override_notes}
                  onChange={(e) => setFormData({ ...formData, conflict_override_notes: e.target.value })}
                />
              )}
            </div>
          )}

          <div className="space-y-4 mt-2">
            <div className="space-y-1">
              <Label>Session Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Critical Minerals & Battery Technology Plenary"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Event Day *</Label>
                <Select
                  value={formData.event_day_id}
                  onValueChange={(val) => setFormData({ ...formData, event_day_id: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select day..." />
                  </SelectTrigger>
                  <SelectContent>
                    {eventDays.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        Day {d.day_number} ({d.date})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Program Category</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(val) => setFormData({ ...formData, category_id: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Venue / Hall</Label>
                <Select
                  value={formData.venue_id}
                  onValueChange={(val) => setFormData({ ...formData, venue_id: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select venue..." />
                  </SelectTrigger>
                  <SelectContent>
                    {venues.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Start Time * (HH:mm)</Label>
                <Input
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  placeholder="09:00"
                />
              </div>

              <div className="space-y-1">
                <Label>End Time * (HH:mm)</Label>
                <Input
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  placeholder="10:30"
                />
              </div>
            </div>

            {/* Conflict pre-checker button */}
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={handleRunConflictCheck}
              >
                <CheckCircle className="w-3.5 h-3.5 mr-1 text-golden-deep" />
                Check Venue & Speaker Conflicts
              </Button>
            </div>

            {/* Speakers multi-select */}
            <div className="space-y-1">
              <Label className="text-primary font-semibold text-xs">Assigned Speakers</Label>
              <div className="border border-border rounded-lg p-2 max-h-36 overflow-y-auto space-y-1.5 bg-card">
                {speakers.length === 0 ? (
                  <div className="text-xs text-slate-500 italic p-1">No speakers available. Add speakers in Speakers section.</div>
                ) : (
                  speakers.map((spk) => {
                    const isSelected = formData.selectedSpeakerIds.includes(spk.id);
                    return (
                      <label
                        key={spk.id}
                        className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 text-xs text-slate-600 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                selectedSpeakerIds: [...formData.selectedSpeakerIds, spk.id],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                selectedSpeakerIds: formData.selectedSpeakerIds.filter((id) => id !== spk.id),
                              });
                            }
                          }}
                          className="rounded text-golden-deep"
                        />
                        <span className="font-semibold text-slate-800">{spk.name}</span>
                        <span className="text-slate-500">({spk.organization || spk.category})</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label>Short Description</Label>
              <Input
                value={formData.short_description}
                onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                placeholder="Brief summary for calendar view and visitor program cards"
              />
            </div>

            <div className="space-y-1">
              <Label>Detailed Session Notes / Agenda</Label>
              <Textarea
                rows={2}
                value={formData.detailed_description}
                onChange={(e) => setFormData({ ...formData, detailed_description: e.target.value })}
                placeholder="Full agenda, moderator questions, or equipment notes..."
              />
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
            >
              {isCreating || isUpdating ? "Saving..." : editingProgram ? "Update Session" : "Schedule Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
