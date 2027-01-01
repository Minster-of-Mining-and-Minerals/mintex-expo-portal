"use client";

import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, RowsSkeleton } from "@/components/common/StateViews";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { toast } from "sonner";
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
      toast.error(err?.data?.message || "Failed to create sponsorship deliverable");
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
      toast.error(err?.data?.message || "Failed to update fulfillment status");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-800 border border-green-200";
      case "VERIFIED":
        return "bg-green-100 text-green-800 border border-green-200";
      case "SUBMITTED_FOR_REVIEW":
        return "bg-amber-100 text-amber-900 border border-amber-200";
      case "IN_PROGRESS":
        return "bg-sky-100 text-sky-700 border border-sky-200";
      case "PENDING":
      default:
        return "bg-slate-100 text-slate-700 border border-transparent";
    }
  };

  return (
    <div className="w-full space-y-6 text-slate-900">
      <PageHeader
        title="Sponsor Benefits & Fulfillment Tracking"
        description="Monitor, deliver, and verify promised sponsorship deliverables across event editions."
        actions={
          <>
            <NativeSelect
            aria-label="Event edition"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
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
          </NativeSelect>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus />
              Add Deliverable
            </Button>
          </>
        }
      />

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Benefits" value={stats?.total || 0} note="Configured for active sponsors" icon={Award} />

        <KpiTile label="Completed" value={stats?.completed || 0} note={<>{stats?.completionRate !== undefined ? `${stats.completionRate}% delivery rate` : "0% delivery rate"}</>} icon={CheckCircle2} tone="success" />

        <KpiTile label="In Progress" value={stats?.inProgress || 0} note="Under active fulfillment" icon={Clock} tone="info" />

        <KpiTile label="Pending Action" value={stats?.pending || 0} note="Awaiting organizer assignment" icon={AlertCircle} tone="warning" />
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <Input aria-label="Search by sponsor or benefit"
            type="text"
            placeholder="Search by sponsor or benefit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
        className="pl-9"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-500" />
          <NativeSelect aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="SUBMITTED_FOR_REVIEW">SUBMITTED_FOR_REVIEW</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="COMPLETED">COMPLETED</option>
          </NativeSelect>
        </div>
      </div>

      {/* Deliverables Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Benefit / Deliverable</TableHead>
                <TableHead>Sponsor</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fulfillmentsLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="p-0">
                    <RowsSkeleton />
                  </TableCell>
                </TableRow>
              ) : filteredFulfillments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="whitespace-normal">
                    <EmptyState icon={Award} title="No deliverables found for this event or filter." />
                  </TableCell>
                </TableRow>
              ) : (
                filteredFulfillments.map((item: SponsorBenefitFulfillmentItem) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{item.benefit_name}</div>
                      {item.notes && <div className="text-xs text-slate-500 truncate max-w-xs">{item.notes}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-slate-700">{item.sponsor_name || "Sponsor Company"}</div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                        {item.benefit_category}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {item.deadline_date ? new Date(item.deadline_date).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadge(item.status)}`}>
                        {item.status.replace(/_/g, " ")}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleOpenUpdate(item)}>
                        Update
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <AdminDialog title="Add Sponsor Deliverable" onClose={() => setIsCreateModalOpen(false)}>
            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label htmlFor="f-sponsor-company-name" className="mb-1.5 block text-sm font-medium text-slate-700">Sponsor Company Name *</label>
                <Input id="f-sponsor-company-name"
                  type="text"
                  required
                  value={createForm.sponsor_name}
                  onChange={(e) => setCreateForm({ ...createForm, sponsor_name: e.target.value })}
                  placeholder="e.g. Midroc Mining Corp"
                />
              </div>

              <div>
                <label htmlFor="f-benefit-deliverable-name" className="mb-1.5 block text-sm font-medium text-slate-700">Benefit / Deliverable Name *</label>
                <Input id="f-benefit-deliverable-name"
                  type="text"
                  required
                  value={createForm.benefit_name}
                  onChange={(e) => setCreateForm({ ...createForm, benefit_name: e.target.value })}
                  placeholder="e.g. Keynote Opening Video 60s"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-category" className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
                  <NativeSelect id="f-category"
                    value={createForm.benefit_category}
                    onChange={(e: any) => setCreateForm({ ...createForm, benefit_category: e.target.value })}
        className="w-full"
                  >
                    <option value="BRANDING">BRANDING</option>
                    <option value="BOOTH">BOOTH</option>
                    <option value="SPEAKING">SPEAKING</option>
                    <option value="PROMOTION">PROMOTION</option>
                    <option value="PASSES">PASSES</option>
                    <option value="OTHER">OTHER</option>
                  </NativeSelect>
                </div>

                <div>
                  <label htmlFor="f-deadline-date" className="mb-1.5 block text-sm font-medium text-slate-700">Deadline Date</label>
                  <Input id="f-deadline-date"
                    type="date"
                    value={createForm.deadline_date}
                    onChange={(e) => setCreateForm({ ...createForm, deadline_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="f-fulfillment-notes" className="mb-1.5 block text-sm font-medium text-slate-700">Fulfillment Notes</label>
                <Textarea id="f-fulfillment-notes"
                  rows={2}
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  placeholder="Specifications, links, or delivery criteria..."
                />
              </div>

              <DialogActions>
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={isCreating}>
                  {isCreating ? "Saving..." : "Create Deliverable"}
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}

      {/* Update Modal */}
      {isUpdateModalOpen && selectedItem && (
        <AdminDialog
          title="Update Deliverable Status"
          bodyClassName="space-y-4"
          onClose={() => {
            setIsUpdateModalOpen(false);
            setSelectedItem(null);
          }}
        >
            <div className="bg-slate-50 p-3 rounded-lg border border-border text-sm text-slate-600 space-y-1">
              <div>
                <span className="text-slate-500">Deliverable:</span>{" "}
                <span className="font-semibold text-slate-900">{selectedItem.benefit_name}</span>
              </div>
              <div>
                <span className="text-slate-500">Sponsor:</span>{" "}
                <span className="font-semibold text-slate-900">{selectedItem.sponsor_name || "Sponsor"}</span>
              </div>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-4 text-sm">
              <div>
                <label htmlFor="f-status" className="mb-1.5 block text-sm font-medium text-slate-700">Status *</label>
                <NativeSelect id="f-status"
                  value={updateForm.status}
                  onChange={(e: any) => setUpdateForm({ ...updateForm, status: e.target.value })}
        className="w-full"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="SUBMITTED_FOR_REVIEW">SUBMITTED_FOR_REVIEW</option>
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="COMPLETED">COMPLETED</option>
                </NativeSelect>
              </div>

              <div>
                <label htmlFor="f-evidence-proof-url" className="mb-1.5 block text-sm font-medium text-slate-700">Evidence / Proof URL</label>
                <Input id="f-evidence-proof-url"
                  type="url"
                  value={updateForm.evidence_url}
                  onChange={(e) => setUpdateForm({ ...updateForm, evidence_url: e.target.value })}
                  placeholder="https://storage... or photo proof link"
                />
              </div>

              <div>
                <label htmlFor="f-update-notes" className="mb-1.5 block text-sm font-medium text-slate-700">Update Notes</label>
                <Textarea id="f-update-notes"
                  rows={3}
                  value={updateForm.notes}
                  onChange={(e) => setUpdateForm({ ...updateForm, notes: e.target.value })}
                  placeholder="Verification notes or fulfillment details..."
                />
              </div>

              <DialogActions>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsUpdateModalOpen(false);
                    setSelectedItem(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isUpdating}>
                  {isUpdating ? "Updating..." : "Save Changes"}
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}
    </div>
  );
}
