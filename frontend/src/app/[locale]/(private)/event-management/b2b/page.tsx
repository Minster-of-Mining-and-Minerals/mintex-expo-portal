"use client";

import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { toast } from "sonner";
import React, { useState } from "react";
import {
  useListB2BMeetingsQuery,
  useUpdateB2BMeetingStatusMutation,
  useGetB2BAnalyticsQuery,
  useGetAdminEventsQuery,
} from "@/redux/api/eventManagementApi";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  RefreshCw,
  Search,
  UsersRound,
  TrendingUp,
  MessageSquare,
} from "lucide-react";
import type { B2BMeetingItem } from "@/redux/types/eventManagement";

export default function B2BMatchmakingPage() {
  const { data: eventsData } = useGetAdminEventsQuery({ page: 1, limit: 10 });
  const events = eventsData?.data || [];
  const activeEvent = events[0];
  const eventId = activeEvent?.event_id;

  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const { data: b2bData, isLoading, refetch } = useListB2BMeetingsQuery({
    event_id: eventId,
    status: statusFilter || undefined,
    search: searchQuery || undefined,
    page,
    limit: 20,
  });

  const meetings = b2bData?.data || [];
  const meta = b2bData?.meta;

  const { data: analyticsData } = useGetB2BAnalyticsQuery(
    eventId ? { event_id: eventId } : undefined
  );
  const analytics = analyticsData?.data;

  // Status update modal
  const [selectedMeeting, setSelectedMeeting] = useState<B2BMeetingItem | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [responseNotes, setResponseNotes] = useState<string>("");
  const [meetingDate, setMeetingDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");

  const [updateStatus, { isLoading: isUpdating }] = useUpdateB2BMeetingStatusMutation();

  const handleOpenStatusModal = (meeting: B2BMeetingItem) => {
    setSelectedMeeting(meeting);
    setNewStatus(meeting.status);
    setResponseNotes(meeting.response_notes || "");
    setMeetingDate(meeting.meeting_date || "");
    setStartTime(meeting.start_time || "");
    setEndTime(meeting.end_time || "");
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting) return;

    try {
      await updateStatus({
        id: selectedMeeting.id,
        status: newStatus,
        response_notes: responseNotes,
        meeting_date: meetingDate || undefined,
        start_time: startTime || undefined,
        end_time: endTime || undefined,
      }).unwrap();

      setSelectedMeeting(null);
      refetch();
    } catch (err: any) {
      toast.error(err.data?.message || "Failed to update meeting status.");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACCEPTED":
        return <Badge className="bg-green-100 text-green-800 border border-green-200">ACCEPTED</Badge>;
      case "PENDING":
        return <Badge className="bg-amber-100 text-amber-900 border border-amber-200">PENDING</Badge>;
      case "REJECTED":
        return <Badge className="bg-red-100 text-red-700 border border-red-200">REJECTED</Badge>;
      case "COMPLETED":
        return <Badge className="bg-sky-100 text-sky-700 border border-sky-200">COMPLETED</Badge>;
      case "CANCELLED":
        return <Badge className="bg-neutral-500/20 text-slate-500 border border-neutral-500/40">CANCELLED</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const columns = [
    {
      header: "Meeting Title & Purpose",
      accessorKey: "title",
      cell: ({ row }: any) => (
        <div className="space-y-1 max-w-sm">
          <div className="font-semibold text-slate-900 text-sm">
            {row.original.title}
          </div>
          {row.original.purpose && (
            <div className="text-xs text-slate-500 line-clamp-2">
              {row.original.purpose}
            </div>
          )}
        </div>
      ),
    },
    {
      header: "Requester",
      accessorKey: "requester_company_name",
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-xs text-primary">
            {row.original.requester_company_name}
          </div>
          <div className="text-xs text-slate-500">
            {row.original.requester_contact_name}
          </div>
        </div>
      ),
    },
    {
      header: "Target Company",
      accessorKey: "target_company_name",
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-xs text-slate-900">
            {row.original.target_company_name}
          </div>
          <div className="text-xs text-slate-500">
            {row.original.target_contact_name}
          </div>
        </div>
      ),
    },
    {
      header: "Schedule & Location",
      id: "schedule",
      cell: ({ row }: any) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center gap-1 text-slate-600">
            <Calendar className="w-3 h-3 text-primary" />
            {row.original.meeting_date || "Date TBA"}
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <Clock className="w-3 h-3 text-primary" />
            {row.original.start_time ? `${row.original.start_time} - ${row.original.end_time || ""}` : "Time TBA"}
          </div>
          <div className="flex items-center gap-1 text-neutral-500 text-xs">
            <MapPin className="w-3 h-3" />
            {row.original.location_details || row.original.location_type}
          </div>
        </div>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }: any) => getStatusBadge(row.original.status),
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }: any) => (
        <Button
          size="sm"
          variant="outline"
          className="border-input text-primary hover:bg-slate-50 h-7 text-xs"
          onClick={() => handleOpenStatusModal(row.original)}
        >
          Manage Meeting
        </Button>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="B2B Matchmaking & Meeting Oversight"
        status={<Badge variant="outline">{activeEvent?.edition || "2026"}</Badge>}
        description="Oversee business-to-business meeting requests, assign dedicated meeting halls or booth tables, and moderate matchmaking status."
      />

      <div className="space-y-4">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiTile label="Total Requests" value={analytics?.totalRequests || 0} />
          <KpiTile label="Confirmed" value={analytics?.confirmedMeetings || 0} tone="success" />
          <KpiTile label="Completed" value={analytics?.completedMeetings || 0} tone="info" />
          <KpiTile label="Pending Review" value={analytics?.pendingMeetings || 0} tone="warning" />
          <KpiTile label="Acceptance Rate" value={<>{analytics?.acceptanceRate || 0}%</>} />
        </div>

        {/* Filters and DataTable */}
        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4 text-slate-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                B2B Meetings Registry
              </h3>
              <p className="text-xs text-slate-500">
                Filter and oversee business matchmaking appointments scheduled during the expo.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Input
                  aria-label="Search meeting, company"
                  placeholder="Search meeting, company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-xs h-9 pl-8"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              </div>
              <NativeSelect aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="REJECTED">Rejected</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </NativeSelect>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={meetings}
            totalPageCount={meta?.totalPages || 1}
            handlePagination={(newIdx: number) => setPage(newIdx + 1)}
            tablePageSize={20}
            currentIndex={page - 1}
          />
        </div>
      </div>

      {/* MANAGE STATUS MODAL */}
      {selectedMeeting && (
        <AdminDialog size="sm" title="Manage B2B Meeting" onClose={() => setSelectedMeeting(null)} bodyClassName="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-border text-sm space-y-1">
              <div><strong className="text-slate-500">Meeting:</strong> {selectedMeeting.title}</div>
              <div><strong className="text-slate-500">Requester:</strong> {selectedMeeting.requester_company_name}</div>
              <div><strong className="text-slate-500">Target:</strong> {selectedMeeting.target_company_name}</div>
            </div>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label htmlFor="f-status" className="mb-1.5 block text-sm font-medium text-slate-700">Status</label>
                <NativeSelect id="f-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
        className="w-full"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="ACCEPTED">ACCEPTED (Confirmed)</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </NativeSelect>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-date" className="mb-1.5 block text-sm font-medium text-slate-700">Date</label>
                  <Input id="f-date"
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="bg-card border-input text-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="f-start-time" className="mb-1.5 block text-sm font-medium text-slate-700">Start Time</label>
                  <Input id="f-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-card border-input text-slate-900 text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="f-administrative-response-notes" className="mb-1.5 block text-sm font-medium text-slate-700">Administrative / Response Notes</label>
                <Textarea id="f-administrative-response-notes"
                  rows={3}
                  value={responseNotes}
                  onChange={(e) => setResponseNotes(e.target.value)}
                  placeholder="e.g. Assigned to Business Matchmaking Hall Table 4..."
                />
              </div>

              <DialogActions>
                <Button type="button" variant="outline" onClick={() => setSelectedMeeting(null)}>
                  Cancel
                </Button>
                <Button type="submit" loading={isUpdating}>
                  {isUpdating ? "Saving..." : "Save Changes"}
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}
    </div>
  );
}
