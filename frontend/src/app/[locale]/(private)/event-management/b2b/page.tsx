"use client";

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
  Briefcase,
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
      alert(err.data?.message || "Failed to update meeting status.");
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
          <div className="text-[11px] text-slate-500">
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
          <div className="text-[11px] text-slate-500">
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
          <div className="flex items-center gap-1 text-neutral-500 text-[11px]">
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
    <div className="w-full min-h-screen pb-12 space-y-6">
      {/* Top Banner */}
      <div className="bg-card border-b border-border px-6 py-6 shadow-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-100 border border-input rounded-xl text-primary">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                B2B Matchmaking & Meeting Oversight
                <Badge className="bg-slate-100 text-primary border border-input">
                  {activeEvent?.edition || "2026"}
                </Badge>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Oversee business-to-business meeting requests, assign dedicated meeting halls or booth tables, and moderate matchmaking status.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-card border border-border p-4 rounded-xl">
            <span className="text-xs text-slate-500 font-medium">Total Requests</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalRequests || 0}
            </div>
          </div>
          <div className="bg-card border border-border p-4 rounded-xl">
            <span className="text-xs text-slate-500 font-medium">Confirmed</span>
            <div className="text-2xl font-bold text-green-800 mt-1">
              {analytics?.confirmedMeetings || 0}
            </div>
          </div>
          <div className="bg-card border border-border p-4 rounded-xl">
            <span className="text-xs text-slate-500 font-medium">Completed</span>
            <div className="text-2xl font-bold text-sky-700 mt-1">
              {analytics?.completedMeetings || 0}
            </div>
          </div>
          <div className="bg-card border border-border p-4 rounded-xl">
            <span className="text-xs text-slate-500 font-medium">Pending Review</span>
            <div className="text-2xl font-bold text-amber-900 mt-1">
              {analytics?.pendingMeetings || 0}
            </div>
          </div>
          <div className="bg-card border border-border p-4 rounded-xl">
            <span className="text-xs text-slate-500 font-medium">Acceptance Rate</span>
            <div className="text-2xl font-bold text-primary mt-1">
              {analytics?.acceptanceRate || 0}%
            </div>
          </div>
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
                  placeholder="Search meeting, company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-xs h-9 pl-8"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-neutral-100 border border-neutral-300 rounded-md px-3 py-1.5 text-xs text-slate-900"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="REJECTED">Rejected</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="bg-card border border-input rounded-xl max-w-md w-full p-3 sm:p-4 relative text-slate-900 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary" />
              Manage B2B Meeting
            </h3>

            <div className="p-3 rounded-lg bg-slate-50 border border-border text-xs space-y-1">
              <div><strong className="text-slate-500">Meeting:</strong> {selectedMeeting.title}</div>
              <div><strong className="text-slate-500">Requester:</strong> {selectedMeeting.requester_company_name}</div>
              <div><strong className="text-slate-500">Target:</strong> {selectedMeeting.target_company_name}</div>
            </div>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full bg-card border border-input text-slate-900 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ring"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="ACCEPTED">ACCEPTED (Confirmed)</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                  <Input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="bg-card border-input text-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Start Time</label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-card border-input text-slate-900 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Administrative / Response Notes</label>
                <textarea
                  rows={3}
                  value={responseNotes}
                  onChange={(e) => setResponseNotes(e.target.value)}
                  placeholder="e.g. Assigned to Business Matchmaking Hall Table 4..."
                  className="w-full bg-card border border-input text-slate-900 rounded-lg p-2.5 text-xs focus:outline-none focus:border-ring"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedMeeting(null)}
                  className="text-xs border-input"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isUpdating}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs"
                >
                  {isUpdating ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
