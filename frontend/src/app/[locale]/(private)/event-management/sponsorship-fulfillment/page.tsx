"use client";

import React, { useState } from "react";
import {
  useGetAdminEventsQuery,
  useListFulfillmentsQuery,
  useGetFulfillmentStatsQuery,
  useCreateFulfillmentMutation,
  useUpdateFulfillmentStatusMutation,
  SponsorBenefitFulfillmentItem,
} from "@/redux/api/eventManagementApi";
import { EventEditionItem } from "@/redux/types/eventManagement";
import {
  Award,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Filter,
  Search,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  Loader2,
  FileCheck2,
  TrendingUp,
} from "lucide-react";

export default function SponsorshipFulfillmentPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<SponsorBenefitFulfillmentItem | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState({
    registration_id: "",
    sponsor_name: "",
    benefit_name: "",
    benefit_category: "BRANDING" as const,
    deadline_date: "",
    notes: "",
  });

  const [updateForm, setUpdateForm] = useState({
    status: "IN_PROGRESS" as const,
    notes: "",
    evidence_url: "",
  });

  // Queries
  const { data: eventsData, isLoading: eventsLoading } = useGetAdminEventsQuery({ limit: 50 });
  const events: EventEditionItem[] = eventsData?.data || [];

  // Set default event once loaded
  React.useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(String(events[0].event_id));
    }
  }, [events, selectedEventId]);

  const {
    data: fulfillmentsData,
    isLoading: fulfillmentsLoading,
    refetch: refetchFulfillments,
  } = useListFulfillmentsQuery(
    {
      event_id: selectedEventId || undefined,
      status: statusFilter || undefined,
      limit: 100,
    },
    { skip: !selectedEventId }
  );

  const { data: statsData, isLoading: statsLoading } = useGetFulfillmentStatsQuery(
    { event_id: selectedEventId },
    { skip: !selectedEventId }
  );

  const [createFulfillment, { isLoading: isCreating }] = useCreateFulfillmentMutation();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateFulfillmentStatusMutation();

  const fulfillments = fulfillmentsData?.data || [];
  const stats = statsData?.data;

  // Filter fulfillments by search
  const filteredFulfillments = fulfillments.filter((item: SponsorBenefitFulfillmentItem) => {
    const matchesSearch =
      !searchQuery ||
      item.benefit_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sponsor_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const handleOpenUpdate = (item: SponsorBenefitFulfillmentItem) => {
    setSelectedItem(item);
    setUpdateForm({
      status: (item.status as any) || "IN_PROGRESS",
      notes: item.notes || "",
      evidence_url: item.evidence_url || "",
    });
    setIsUpdateModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !createForm.benefit_name || !createForm.sponsor_name) return;
    try {
      await createFulfillment({
        event_id: selectedEventId,
        registration_id: createForm.registration_id || "1",
        sponsor_name: createForm.sponsor_name,
        benefit_name: createForm.benefit_name,
        benefit_category: createForm.benefit_category,
        deadline_date: createForm.deadline_date ? new Date(createForm.deadline_date).toISOString() : undefined,
        notes: createForm.notes || undefined,
        status: "PENDING",
      }).unwrap();
      setIsCreateModalOpen(false);
      setCreateForm({
        registration_id: "",
        sponsor_name: "",
        benefit_name: "",
        benefit_category: "BRANDING",
        deadline_date: "",
        notes: "",
      });
      refetchFulfillments();
    } catch (err: any) {
      alert(err?.data?.message || "Failed to create sponsorship deliverable");
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    try {
      await updateStatus({
        id: selectedItem.id,
        status: updateForm.status,
        notes: updateForm.notes || undefined,
        evidence_url: updateForm.evidence_url || undefined,
      }).unwrap();
      setIsUpdateModalOpen(false);
      setSelectedItem(null);
      refetchFulfillments();
    } catch (err: any) {
      alert(err?.data?.message || "Failed to update fulfillment status");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40";
      case "VERIFIED":
        return "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40";
      case "SUBMITTED_FOR_REVIEW":
        return "bg-amber-500/20 text-amber-400 border border-amber-500/40";
      case "IN_PROGRESS":
        return "bg-blue-500/20 text-blue-400 border border-blue-500/40";
      case "PENDING":
      default:
        return "bg-slate-700/50 text-slate-300 border border-slate-600";
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#07101E] text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#D4AF37] font-semibold mb-1">
            <Award className="w-4 h-4" />
            <span>Sponsorship Management</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Sponsor Benefits & Fulfillment Tracking
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor, deliver, and verify promised sponsorship deliverables across event editions.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#0B1527] border border-slate-700 hover:border-[#D4AF37] text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37] transition"
          >
            {eventsLoading ? (
              <option>Loading events...</option>
            ) : (
              events.map((ev: EventEditionItem) => (
                <option key={ev.event_id} value={ev.event_id}>
                  {ev.title} ({ev.edition || "Current"})
                </option>
              ))
            )}
          </select>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C5A028] text-black font-semibold text-sm px-4 py-2 rounded-lg shadow-lg shadow-[#D4AF37]/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Deliverable</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Benefits</span>
            <Award className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div className="text-3xl font-bold text-white mt-3">{stats?.total || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Configured for active sponsors</div>
        </div>

        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-emerald-400 mt-3">{stats?.completed || 0}</div>
          <div className="text-xs text-slate-500 mt-1">
            {stats?.completionRate !== undefined ? `${stats.completionRate}% delivery rate` : "0% delivery rate"}
          </div>
        </div>

        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">In Progress</span>
            <Clock className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-bold text-blue-400 mt-3">{stats?.inProgress || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Under active fulfillment</div>
        </div>

        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Pending Action</span>
            <AlertCircle className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-amber-400 mt-3">{stats?.pending || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Awaiting organizer assignment</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by sponsor or benefit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#07101E] border border-slate-700 text-sm text-white rounded-lg pl-9 pr-4 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37]"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#07101E] border border-slate-700 text-sm text-white rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37]"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="SUBMITTED_FOR_REVIEW">SUBMITTED_FOR_REVIEW</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
        </div>
      </div>

      {/* Deliverables Table */}
      <div className="bg-[#0D1829] border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B1527] text-xs font-semibold text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4">Benefit / Deliverable</th>
                <th className="py-3 px-4">Sponsor</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {fulfillmentsLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#D4AF37]" />
                    Loading sponsorship deliverables...
                  </td>
                </tr>
              ) : filteredFulfillments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No deliverables found for this event or filter.
                  </td>
                </tr>
              ) : (
                filteredFulfillments.map((item: SponsorBenefitFulfillmentItem) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{item.benefit_name}</div>
                      {item.notes && <div className="text-xs text-slate-400 truncate max-w-xs">{item.notes}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{item.sponsor_name || "Sponsor Company"}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-mono bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                        {item.benefit_category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300">
                      {item.deadline_date ? new Date(item.deadline_date).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadge(item.status)}`}>
                        {item.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenUpdate(item)}
                        className="px-3 py-1 bg-slate-800 hover:bg-[#D4AF37] hover:text-black text-slate-200 text-xs font-medium rounded transition"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1829] border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#D4AF37]" />
              Add Sponsor Deliverable
            </h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Sponsor Company Name *</label>
                <input
                  type="text"
                  required
                  value={createForm.sponsor_name}
                  onChange={(e) => setCreateForm({ ...createForm, sponsor_name: e.target.value })}
                  placeholder="e.g. Midroc Mining Corp"
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Benefit / Deliverable Name *</label>
                <input
                  type="text"
                  required
                  value={createForm.benefit_name}
                  onChange={(e) => setCreateForm({ ...createForm, benefit_name: e.target.value })}
                  placeholder="e.g. Keynote Opening Video 60s"
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={createForm.benefit_category}
                    onChange={(e: any) => setCreateForm({ ...createForm, benefit_category: e.target.value })}
                    className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                  >
                    <option value="BRANDING">BRANDING</option>
                    <option value="BOOTH">BOOTH</option>
                    <option value="SPEAKING">SPEAKING</option>
                    <option value="PROMOTION">PROMOTION</option>
                    <option value="PASSES">PASSES</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={createForm.deadline_date}
                    onChange={(e) => setCreateForm({ ...createForm, deadline_date: e.target.value })}
                    className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Fulfillment Notes</label>
                <textarea
                  rows={2}
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  placeholder="Specifications, links, or delivery criteria..."
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 bg-[#D4AF37] hover:bg-[#C5A028] text-black font-semibold rounded-lg text-sm transition disabled:opacity-50"
                >
                  {isCreating ? "Saving..." : "Create Deliverable"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Modal */}
      {isUpdateModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1829] border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#D4AF37]" />
              Update Deliverable Status
            </h2>
            <div className="bg-[#07101E] p-3 rounded-lg border border-slate-800 text-xs text-slate-300 space-y-1">
              <div>
                <span className="text-slate-400">Deliverable:</span>{" "}
                <span className="font-semibold text-white">{selectedItem.benefit_name}</span>
              </div>
              <div>
                <span className="text-slate-400">Sponsor:</span>{" "}
                <span className="font-semibold text-white">{selectedItem.sponsor_name || "Sponsor"}</span>
              </div>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Status *</label>
                <select
                  value={updateForm.status}
                  onChange={(e: any) => setUpdateForm({ ...updateForm, status: e.target.value })}
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="SUBMITTED_FOR_REVIEW">SUBMITTED_FOR_REVIEW</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Evidence / Proof URL</label>
                <input
                  type="url"
                  value={updateForm.evidence_url}
                  onChange={(e) => setUpdateForm({ ...updateForm, evidence_url: e.target.value })}
                  placeholder="https://storage... or photo proof link"
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Update Notes</label>
                <textarea
                  rows={3}
                  value={updateForm.notes}
                  onChange={(e) => setUpdateForm({ ...updateForm, notes: e.target.value })}
                  placeholder="Verification notes or fulfillment details..."
                  className="w-full bg-[#07101E] border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsUpdateModalOpen(false);
                    setSelectedItem(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-[#D4AF37] hover:bg-[#C5A028] text-black font-semibold rounded-lg text-sm transition disabled:opacity-50"
                >
                  {isUpdating ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
