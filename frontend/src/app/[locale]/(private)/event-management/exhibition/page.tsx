"use strict";
"use client";

import React, { useState, useEffect } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetAdminEventsQuery,
  useGetExhibitionAreasQuery,
  useCreateExhibitionAreaMutation,
  useGetExhibitionSlotsQuery,
  useCreateExhibitionSlotMutation,
  useGetEligibleCompaniesQuery,
  useAllocateExhibitionSlotMutation,
  useReleaseExhibitionSlotMutation,
} from "@/redux/api/eventManagementApi";
import type {
  ExhibitionAreaItem,
  ExhibitionSlotItem,
  SlotStatus,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Building2,
  Plus,
  CheckCircle,
  LayoutGrid,
  List,
  MapPin,
  Sparkles,
  Maximize2,
  Lock,
  Unlock,
  Building,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminExhibitionPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [selectedAreaId, setSelectedAreaId] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [isAddAreaModalOpen, setIsAddAreaModalOpen] = useState(false);

  const [selectedSlotForAction, setSelectedSlotForAction] = useState<ExhibitionSlotItem | null>(null);
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<string>("");
  const [allocationNotes, setAllocationNotes] = useState<string>("");

  // New slot form
  const [newSlotData, setNewSlotData] = useState({
    slot_code: "",
    slot_name: "",
    exhibition_area_id: "",
    dimensions: "3m x 3m",
    area_sqm: 9.0,
    slot_type: "Standard Booth",
    price: 150000.0,
    currency: "ETB",
  });

  // New area form
  const [newAreaData, setNewAreaData] = useState({
    name: "",
    code: "",
    floor: "Ground Floor",
    capacity: 50,
  });

  const { data: eventsResp } = useGetAdminEventsQuery();
  const events = eventsResp?.data || [];

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].event_id);
    }
  }, [events, selectedEventId]);

  const activeEvent = events.find((e) => e.event_id === selectedEventId);

  const { data: areasResp } = useGetExhibitionAreasQuery(
    { event_id: selectedEventId || undefined },
    { skip: !selectedEventId }
  );
  const areas = areasResp?.data || [];

  const { data: slotsResp, isLoading } = useGetExhibitionSlotsQuery(
    {
      event_id: selectedEventId || undefined,
      exhibition_area_id: selectedAreaId !== "ALL" ? selectedAreaId : undefined,
      status: statusFilter !== "ALL" ? statusFilter : undefined,
      search: search || undefined,
      page,
      limit: pageSize,
    },
    { skip: !selectedEventId }
  );
  const slots = slotsResp?.data || [];
  const totalPages = slotsResp?.meta?.totalPages || 1;

  const { data: eligibleResp } = useGetEligibleCompaniesQuery(
    { event_id: selectedEventId || undefined },
    { skip: !selectedEventId }
  );
  const eligibleCompanies = eligibleResp?.data || [];

  const [allocateSlot, { isLoading: isAllocating }] = useAllocateExhibitionSlotMutation();
  const [releaseSlot, { isLoading: isReleasing }] = useReleaseExhibitionSlotMutation();
  const [createSlot, { isLoading: isCreatingSlot }] = useCreateExhibitionSlotMutation();
  const [createArea, { isLoading: isCreatingArea }] = useCreateExhibitionAreaMutation();

  const handleOpenAllocate = (slot: ExhibitionSlotItem) => {
    setSelectedSlotForAction(slot);
    setSelectedRegistrationId("");
    setAllocationNotes("");
    setIsAllocateModalOpen(true);
  };

  const handleConfirmAllocation = async () => {
    if (!selectedSlotForAction || !selectedRegistrationId) {
      toast.error("Please select an approved registered company");
      return;
    }

    try {
      await allocateSlot({
        slot_id: selectedSlotForAction.id,
        registration_id: selectedRegistrationId,
        notes: allocationNotes,
      }).unwrap();
      toast.success(`Slot ${selectedSlotForAction.slot_code} successfully allocated!`);
      setIsAllocateModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to allocate slot");
    }
  };

  const handleReleaseSlot = async (slot: ExhibitionSlotItem) => {
    if (confirm(`Release slot ${slot.slot_code}? It will become AVAILABLE again.`)) {
      try {
        await releaseSlot({
          slot_id: slot.id,
          release_reason: "Released via Admin Exhibition Space Manager",
        }).unwrap();
        toast.success(`Slot ${slot.slot_code} released successfully`);
      } catch (err: any) {
        toast.error(err?.data?.message || "Failed to release slot");
      }
    }
  };

  const handleCreateSlotSubmit = async () => {
    if (!newSlotData.slot_code || !newSlotData.exhibition_area_id) {
      toast.error("Please fill in Slot Code and Exhibition Area");
      return;
    }
    try {
      await createSlot({
        ...newSlotData,
        event_id: selectedEventId,
      }).unwrap();
      toast.success("Exhibition slot created");
      setIsAddSlotModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to create slot");
    }
  };

  const handleCreateAreaSubmit = async () => {
    if (!newAreaData.name) {
      toast.error("Please fill in Area Name");
      return;
    }
    try {
      await createArea({
        ...newAreaData,
        event_id: selectedEventId,
      }).unwrap();
      toast.success("Exhibition area created");
      setIsAddAreaModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to create area");
    }
  };

  const columns: ColumnDef<ExhibitionSlotItem, any>[] = [
    {
      accessorKey: "slot_code",
      header: "Booth Slot Code",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="space-y-0.5">
            <div className="font-extrabold text-sm text-gray-900 font-mono flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-gray-100 border text-[#b88f14] font-bold">
                {item.slot_code}
              </span>
            </div>
            <div className="text-xs text-gray-500">{item.slot_name}</div>
          </div>
        );
      },
    },
    {
      accessorKey: "area",
      header: "Exhibition Zone & Size",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-gray-800 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              {item.area?.name || "Main Pavilion"}
            </div>
            <div className="text-gray-500">
              {item.dimensions} ({item.area_sqm} sqm) · {item.slot_type}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "allocated_to",
      header: "Assigned Exhibitor Company",
      cell: ({ row }) => {
        const alloc = row.original.allocation;
        if (!alloc) {
          return <span className="text-xs text-emerald-600 font-medium italic">Available for allocation</span>;
        }
        return (
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-gray-900 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-blue-600" />
              {alloc.company_name}
            </div>
            <div className="text-gray-400 font-mono text-[10px]">
              {alloc.registration?.applicant_email || "Allocated"}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        const colorClass =
          status === "AVAILABLE"
            ? "bg-emerald-100 text-emerald-800 border-emerald-300"
            : status === "ALLOCATED"
            ? "bg-blue-100 text-blue-800 border-blue-300"
            : status === "RESERVED"
            ? "bg-amber-100 text-amber-800 border-amber-300"
            : "bg-gray-100 text-gray-600 border-gray-300";
        return (
          <Badge variant="outline" className={`font-bold text-xs ${colorClass}`}>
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
        if (item.status === "AVAILABLE") {
          return (
            <Button
              size="sm"
              className="h-8 text-xs bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={() => handleOpenAllocate(item)}
            >
              <Lock className="w-3 h-3 mr-1" />
              Allocate Slot
            </Button>
          );
        }
        if (item.status === "ALLOCATED") {
          return (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs text-red-600 hover:bg-red-50 hover:border-red-300 font-semibold"
              onClick={() => handleReleaseSlot(item)}
            >
              <Unlock className="w-3 h-3 mr-1" />
              Release
            </Button>
          );
        }
        return null;
      },
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Event Selector & Top Stats Bar */}
      <div className="bg-[#18181b] border border-amber-900/40 rounded-xl p-5 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-amber-200/70 font-bold">Exhibition Management</div>
          <div className="text-xl font-extrabold text-[#d4af37] mt-0.5">
            {activeEvent?.title || "Select Event Edition"}
          </div>
        </div>
        <div className="w-72">
          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
            <SelectTrigger className="bg-black/60 border-amber-500/30 text-white">
              <SelectValue placeholder="Choose Event Edition..." />
            </SelectTrigger>
            <SelectContent>
              {events.map((e) => (
                <SelectItem key={e.event_id} value={e.event_id}>
                  {e.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Total Booth Slots</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">{slots.length}</div>
          </div>
          <Building2 className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-blue-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-200/70">Allocated / Occupied</div>
            <div className="text-3xl font-extrabold text-blue-400 mt-1">
              {slots.filter((s) => s.status === "ALLOCATED" || s.status === "OCCUPIED").length}
            </div>
          </div>
          <Lock className="w-8 h-8 text-blue-400" />
        </div>
        <div className="bg-[#18181b] border border-emerald-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-200/70">Available Booths</div>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {slots.filter((s) => s.status === "AVAILABLE").length}
            </div>
          </div>
          <CheckCircle className="w-8 h-8 text-emerald-500" />
        </div>
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Exhibition Zones</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">{areas.length}</div>
          </div>
          <MapPin className="w-8 h-8 text-[#b88f14]" />
        </div>
      </div>

      {/* Main Tabs: Visual Floor Grid vs Table View */}
      <Tabs defaultValue="grid" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="grid" className="flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4" />
              Interactive Floor Grid
            </TabsTrigger>
            <TabsTrigger value="table" className="flex items-center gap-1.5">
              <List className="w-4 h-4" />
              Booth Directory
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => {
                setNewAreaData({ name: "", code: "", floor: "Ground Floor", capacity: 50 });
                setIsAddAreaModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Zone
            </Button>
            <Button
              size="sm"
              className="text-xs bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={() => {
                setNewSlotData({
                  slot_code: "",
                  slot_name: "",
                  exhibition_area_id: areas[0]?.id || "",
                  dimensions: "3m x 3m",
                  area_sqm: 9.0,
                  slot_type: "Standard Booth",
                  price: 150000.0,
                  currency: "ETB",
                });
                setIsAddSlotModalOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Create Booth Slot
            </Button>
          </div>
        </div>

        {/* TAB 1: VISUAL INTERACTIVE FLOOR GRID */}
        <TabsContent value="grid">
          <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl p-6 shadow-xl space-y-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-lg">Interactive Exhibition Floor Map</h3>
                <p className="text-xs text-[#9CA3AF]">
                  Click on an available booth (green) to immediately allocate it to an approved exhibitor company.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold text-[#D1D5DB]">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500" /> Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-blue-500" /> Allocated
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-amber-500" /> Reserved
                </span>
              </div>
            </div>

            {/* Floor Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 pt-4 border-t border-[rgba(212,175,55,0.2)]">
              {slots.map((slot) => {
                const isAllocated = slot.status === "ALLOCATED";
                const isAvailable = slot.status === "AVAILABLE";
                const allocCompany = slot.allocation?.company_name;

                return (
                  <div
                    key={slot.id}
                    onClick={() => {
                      if (isAvailable) handleOpenAllocate(slot);
                    }}
                    className={`p-3 rounded-xl border transition-all text-center relative flex flex-col justify-between ${
                      isAvailable
                        ? "bg-emerald-50/60 border-emerald-300 hover:border-emerald-500 hover:shadow cursor-pointer"
                        : isAllocated
                        ? "bg-blue-50 border-blue-300 text-blue-900"
                        : "bg-gray-50 border-gray-200 text-gray-500"
                    }`}
                  >
                    <div>
                      <span className="font-mono font-extrabold text-sm block tracking-wider">
                        {slot.slot_code}
                      </span>
                      <span className="text-[10px] text-gray-500 block">{slot.dimensions}</span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-gray-200/60">
                      {isAllocated ? (
                        <span className="text-[11px] font-bold text-blue-700 block truncate" title={allocCompany}>
                          {allocCompany}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 uppercase">
                          Available
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: DATA TABLE VIEW */}
        <TabsContent value="table">
          <TableLayout
            title="Exhibition Booth Slots"
            description="Manage booth slot codes, dimensions, rental pricing, and company allocations."
          >
            <div className="w-full">
              <DataTable
                columns={columns}
                data={slots}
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
        </TabsContent>
      </Tabs>

      {/* Allocate Slot Modal */}
      <Dialog open={isAllocateModalOpen} onOpenChange={setIsAllocateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#b88f14]" />
              Allocate Booth {selectedSlotForAction?.slot_code}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="bg-gray-50 p-3 rounded-lg border text-xs space-y-1">
              <div><strong>Zone:</strong> {selectedSlotForAction?.area?.name || "Main Pavilion"}</div>
              <div><strong>Dimensions:</strong> {selectedSlotForAction?.dimensions} ({selectedSlotForAction?.area_sqm} sqm)</div>
              <div><strong>Booth Type:</strong> {selectedSlotForAction?.slot_type}</div>
            </div>

            <div className="space-y-1">
              <Label>Select Registered Company *</Label>
              <Select value={selectedRegistrationId} onValueChange={setSelectedRegistrationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose eligible company..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {eligibleCompanies.length === 0 ? (
                    <div className="p-2 text-xs text-gray-500 italic">No unallocated approved companies found</div>
                  ) : (
                    eligibleCompanies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.applicant_company || c.applicant_name} ({c.reference_number})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Administrative Notes</Label>
              <Input
                placeholder="Contract reference or specific booth preferences..."
                value={allocationNotes}
                onChange={(e) => setAllocationNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsAllocateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={handleConfirmAllocation}
              disabled={isAllocating}
            >
              {isAllocating ? "Allocating..." : "Confirm Allocation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Slot Modal */}
      <Dialog open={isAddSlotModalOpen} onOpenChange={setIsAddSlotModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Create Exhibition Slot</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1">
              <Label>Slot Code * (e.g. A-016, TECH-09)</Label>
              <Input
                value={newSlotData.slot_code}
                onChange={(e) => setNewSlotData({ ...newSlotData, slot_code: e.target.value })}
                placeholder="A-016"
              />
            </div>
            <div className="space-y-1">
              <Label>Exhibition Area / Zone *</Label>
              <Select
                value={newSlotData.exhibition_area_id}
                onValueChange={(val) => setNewSlotData({ ...newSlotData, exhibition_area_id: val })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose area..." />
                </SelectTrigger>
                <SelectContent>
                  {areas.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Dimensions</Label>
                <Input
                  value={newSlotData.dimensions}
                  onChange={(e) => setNewSlotData({ ...newSlotData, dimensions: e.target.value })}
                  placeholder="3m x 3m"
                />
              </div>
              <div className="space-y-1">
                <Label>Area (sqm)</Label>
                <Input
                  type="number"
                  value={newSlotData.area_sqm}
                  onChange={(e) => setNewSlotData({ ...newSlotData, area_sqm: parseFloat(e.target.value) || 9 })}
                />
              </div>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsAddSlotModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={handleCreateSlotSubmit}
              disabled={isCreatingSlot}
            >
              {isCreatingSlot ? "Creating..." : "Create Slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Area Modal */}
      <Dialog open={isAddAreaModalOpen} onOpenChange={setIsAddAreaModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Add Exhibition Area / Zone</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1">
              <Label>Area Name *</Label>
              <Input
                value={newAreaData.name}
                onChange={(e) => setNewAreaData({ ...newAreaData, name: e.target.value })}
                placeholder="e.g. Technology & Innovation Pavilion"
              />
            </div>
            <div className="space-y-1">
              <Label>Area Code</Label>
              <Input
                value={newAreaData.code}
                onChange={(e) => setNewAreaData({ ...newAreaData, code: e.target.value })}
                placeholder="e.g. TECH-ZONE"
              />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsAddAreaModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={handleCreateAreaSubmit}
              disabled={isCreatingArea}
            >
              {isCreatingArea ? "Saving..." : "Add Zone"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

