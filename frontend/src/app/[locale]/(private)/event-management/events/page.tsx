"use strict";
"use client";

import React, { useState } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetAdminEventsQuery,
  useCreateAdminEventMutation,
  useUpdateAdminEventMutation,
  useToggleAdminEventStatusMutation,
} from "@/redux/api/eventManagementApi";
import type { EventEditionItem, EventStatus } from "@/redux/types/eventManagement";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Globe,
  MapPin,
  Clock,
  Sparkles,
  Building2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventEditionItem | null>(null);

  // Form state
  const [formData, setFormData] = useState<Partial<EventEditionItem>>({
    title: "",
    slug: "",
    edition: new Date().getFullYear().toString(),
    short_description: "",
    description: "",
    banner_url: "",
    venue: "Millennium Hall, Addis Ababa",
    location: "Addis Ababa, Ethiopia",
    organizer: "Ministry of Mines of Ethiopia",
    website: "https://mintex.et",
    contact_email: "expo@mintex.et",
    contact_phone: "+251 11 551 8200",
    start_date: "2026-12-10",
    end_date: "2026-12-15",
    start_time: "09:00",
    end_time: "18:00",
    timezone: "Africa/Addis_Ababa",
    status: "PUBLISHED",
    is_company_registration_open: true,
    is_sponsorship_open: true,
    is_visitor_registration_open: true,
  });

  const { data: response, isLoading } = useGetAdminEventsQuery({
    page,
    limit: pageSize,
    search: search || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
  });

  const [createEvent, { isLoading: isCreating }] = useCreateAdminEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateAdminEventMutation();
  const [toggleStatus] = useToggleAdminEventStatusMutation();

  const events = response?.data || [];
  const totalPages = response?.meta?.totalPages || 1;

  const handleOpenCreate = () => {
    setSelectedEvent(null);
    setFormData({
      title: "",
      slug: "",
      edition: new Date().getFullYear().toString(),
      short_description: "",
      description: "",
      banner_url: "",
      venue: "Millennium Hall, Addis Ababa",
      location: "Addis Ababa, Ethiopia",
      organizer: "Ministry of Mines of Ethiopia",
      website: "https://mintex.et",
      contact_email: "expo@mintex.et",
      contact_phone: "+251 11 551 8200",
      start_date: "2026-12-10",
      end_date: "2026-12-15",
      start_time: "09:00",
      end_time: "18:00",
      timezone: "Africa/Addis_Ababa",
      status: "PUBLISHED",
      is_company_registration_open: true,
      is_sponsorship_open: true,
      is_visitor_registration_open: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (evt: EventEditionItem) => {
    setSelectedEvent(evt);
    setFormData({
      ...evt,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.start_date || !formData.end_date) {
      toast.error("Please fill in Title, Start Date, and End Date");
      return;
    }

    try {
      if (selectedEvent) {
        await updateEvent({
          id: selectedEvent.event_id,
          data: formData,
        }).unwrap();
        toast.success("Event edition updated successfully");
      } else {
        await createEvent(formData).unwrap();
        toast.success("Event edition created successfully with auto-generated days!");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to save event");
    }
  };

  const handleStatusChange = async (id: string, newStatus: EventStatus) => {
    try {
      await toggleStatus({ id, status: newStatus }).unwrap();
      toast.success(`Event status changed to ${newStatus}`);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to update status");
    }
  };

  const columns: ColumnDef<EventEditionItem, any>[] = [
    {
      accessorKey: "title",
      header: "Event Edition",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="space-y-1">
            <div className="font-bold text-gray-900 flex items-center gap-2">
              {item.title}
              {item.edition && (
                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#b88f14]/20 text-[#b88f14]">
                  {item.edition}
                </span>
              )}
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-3">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                {item.venue || item.location || "Millennium Hall"}
              </span>
              {item.slug && <span className="font-mono text-gray-400">/{item.slug}</span>}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "dates",
      header: "Dates & Duration",
      cell: ({ row }) => {
        const item = row.original;
        const daysCount = item.days?.length || 0;
        return (
          <div className="text-xs space-y-1">
            <div className="font-semibold text-gray-800 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#b88f14]" />
              {item.start_date || "—"} to {item.end_date || "—"}
            </div>
            <div className="text-gray-500">
              {daysCount > 0 ? `${daysCount} Event Days Generated` : "Dates not set"}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "registration_open",
      header: "Registration Doors",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex flex-wrap gap-1">
            <Badge
              variant="outline"
              className={item.is_company_registration_open ? "border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px]" : "border-gray-200 text-gray-400 text-[10px]"}
            >
              Exhibitors: {item.is_company_registration_open ? "OPEN" : "CLOSED"}
            </Badge>
            <Badge
              variant="outline"
              className={item.is_sponsorship_open ? "border-amber-300 text-amber-700 bg-amber-50 text-[10px]" : "border-gray-200 text-gray-400 text-[10px]"}
            >
              Sponsors: {item.is_sponsorship_open ? "OPEN" : "CLOSED"}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const item = row.original;
        const isPublished = item.status === "PUBLISHED";
        return (
          <Badge
            className={
              isPublished
                ? "bg-emerald-600 text-white font-semibold"
                : item.status === "DRAFT"
                ? "bg-gray-200 text-gray-800"
                : "bg-amber-600 text-white"
            }
          >
            {item.status}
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
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-semibold hover:border-[#b88f14] hover:text-[#b88f14]"
              onClick={() => handleOpenEdit(item)}
            >
              <Edit className="w-3.5 h-3.5 mr-1" />
              Edit
            </Button>
            <Select
              defaultValue={item.status}
              onValueChange={(val) => handleStatusChange(item.event_id, val as EventStatus)}
            >
              <SelectTrigger className="h-8 w-28 text-xs font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="UNPUBLISHED">Unpublished</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        );
      },
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Total Event Editions</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">{events.length}</div>
          </div>
          <Sparkles className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-emerald-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-200/70">Published Events</div>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {events.filter((e) => e.status === "PUBLISHED").length}
            </div>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </div>
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Total Expo Days Configured</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">
              {events.reduce((acc, e) => acc + (e.days?.length || 0), 0)}
            </div>
          </div>
          <Calendar className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-blue-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-200/70">Exhibitor Portals Open</div>
            <div className="text-3xl font-extrabold text-blue-400 mt-1">
              {events.filter((e) => e.is_company_registration_open).length}
            </div>
          </div>
          <Building2 className="w-8 h-8 text-blue-400" />
        </div>
      </div>

      {/* Main Table Layout */}
      <TableLayout
        title="Expo Event Editions"
        description="Configure major Mintex Expo editions, automatically generate daily programs, and manage registration availability."
        actions={[
          {
            label: "Create Event Edition",
            icon: <Plus className="w-4 h-4 mr-1" />,
            onClick: handleOpenCreate,
          },
        ]}
      >
        <div className="w-full">
          <DataTable
            columns={columns}
            data={events}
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

      {/* Modal Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#b88f14]" />
              {selectedEvent ? "Edit Event Edition" : "Create New Mintex Expo Edition"}
            </DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="general" className="w-full mt-2">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="general">General Info</TabsTrigger>
              <TabsTrigger value="timing">Duration & Days</TabsTrigger>
              <TabsTrigger value="registration">Registration Doors</TabsTrigger>
            </TabsList>

            {/* TAB 1: GENERAL INFO */}
            <TabsContent value="general" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Event Title *</Label>
                  <Input
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. MINTeX EXPO 2026 – Global Mining Summit"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Edition / Year</Label>
                  <Input
                    value={formData.edition || ""}
                    onChange={(e) => setFormData({ ...formData, edition: e.target.value })}
                    placeholder="e.g. 2026"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Event Slug</Label>
                  <Input
                    value={formData.slug || ""}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="e.g. mintex-expo-2026"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Organizer</Label>
                  <Input
                    value={formData.organizer || ""}
                    onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                    placeholder="e.g. Ministry of Mines of Ethiopia"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Venue</Label>
                  <Input
                    value={formData.venue || ""}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="e.g. Millennium Hall, Addis Ababa"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Location / City</Label>
                  <Input
                    value={formData.location || ""}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Addis Ababa, Ethiopia"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Short Teaser Description</Label>
                <Input
                  value={formData.short_description || ""}
                  onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                  placeholder="A concise summary displayed on cards and search results"
                />
              </div>

              <div className="space-y-1">
                <Label>Detailed Description</Label>
                <Textarea
                  rows={3}
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Full background and thematic focus of this expo edition"
                />
              </div>

              <div className="space-y-1">
                <Label>Banner Image URL</Label>
                <Input
                  value={formData.banner_url || ""}
                  onChange={(e) => setFormData({ ...formData, banner_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </TabsContent>

            {/* TAB 2: DURATION & DAYS */}
            <TabsContent value="timing" className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                <strong>Automatic Day Generator:</strong> Setting start and end dates will automatically generate
                corresponding Event Day records (Day 1, Day 2, etc.) for independent daily program scheduling.
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Start Date *</Label>
                  <Input
                    type="date"
                    value={formData.start_date || ""}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>End Date *</Label>
                  <Input
                    type="date"
                    value={formData.end_date || ""}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label>Daily Start Time</Label>
                  <Input
                    value={formData.start_time || "09:00"}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    placeholder="09:00"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Daily End Time</Label>
                  <Input
                    value={formData.end_time || "18:00"}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    placeholder="18:00"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Timezone</Label>
                  <Input
                    value={formData.timezone || "Africa/Addis_Ababa"}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Publication Status</Label>
                <Select
                  value={formData.status || "PUBLISHED"}
                  onValueChange={(val) => setFormData({ ...formData, status: val as EventStatus })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLISHED">Published (Visible Publicly)</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="UNPUBLISHED">Unpublished</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            {/* TAB 3: REGISTRATION SETTINGS */}
            <TabsContent value="registration" className="space-y-4">
              <div className="border rounded-lg p-4 space-y-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-gray-900">Company / Exhibitor Registration</div>
                    <div className="text-xs text-gray-500">Allow companies to submit exhibition booth applications</div>
                  </div>
                  <Switch
                    checked={formData.is_company_registration_open}
                    onCheckedChange={(val) => setFormData({ ...formData, is_company_registration_open: val })}
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div>
                    <div className="font-semibold text-sm text-gray-900">Sponsorship Packages Application</div>
                    <div className="text-xs text-gray-500">Allow companies to apply for dynamic sponsorship packages</div>
                  </div>
                  <Switch
                    checked={formData.is_sponsorship_open}
                    onCheckedChange={(val) => setFormData({ ...formData, is_sponsorship_open: val })}
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div>
                    <div className="font-semibold text-sm text-gray-900">Visitor Public Registration</div>
                    <div className="text-xs text-gray-500">Allow attendees to register for general and VIP visitor badges</div>
                  </div>
                  <Switch
                    checked={formData.is_visitor_registration_open}
                    onCheckedChange={(val) => setFormData({ ...formData, is_visitor_registration_open: val })}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
            >
              {isCreating || isUpdating ? "Saving..." : selectedEvent ? "Save Changes" : "Create Edition"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
