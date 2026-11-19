"use strict";
"use client";

import React, { useState, useEffect } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetAdminEventsQuery,
  useGetCompanyProfilesQuery,
  useUpdateCompanyProfileMutation,
  useAddCompanyProductMutation,
  useAddCompanyActivityMutation,
} from "@/redux/api/eventManagementApi";
import type {
  CompanyExhibitionProfileItem,
  CompanyPromotedProductItem,
  CompanyActivityItem,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Building2,
  Package,
  Calendar,
  Plus,
  Eye,
  CheckCircle,
  ExternalLink,
  QrCode,
  Sparkles,
  MapPin,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminCompanyShowcasePage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<CompanyExhibitionProfileItem | null>(null);

  // New product form
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "Machinery & Equipment",
    description: "",
    promotional_info: "",
  });

  // New activity form
  const [isAddActivityOpen, setIsAddActivityOpen] = useState(false);
  const [newActivity, setNewActivity] = useState({
    title: "",
    event_day_id: "",
    activity_type: "PRODUCT_DEMO",
    start_time: "10:00",
    end_time: "11:00",
    location: "Exhibition Booth",
    description: "",
  });

  const { data: eventsResp } = useGetAdminEventsQuery();
  const events = eventsResp?.data || [];

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].event_id);
    }
  }, [events, selectedEventId]);

  const activeEvent = events.find((e) => e.event_id === selectedEventId);
  const eventDays = activeEvent?.days || [];

  const { data: profilesResp, isLoading } = useGetCompanyProfilesQuery(
    {
      event_id: selectedEventId || undefined,
      search: search || undefined,
      page,
      limit: pageSize,
    },
    { skip: !selectedEventId }
  );

  const profiles = profilesResp?.data || [];
  const totalPages = profilesResp?.meta?.totalPages || 1;

  const [updateProfile] = useUpdateCompanyProfileMutation();
  const [addProduct, { isLoading: isAddingProduct }] = useAddCompanyProductMutation();
  const [addActivity, { isLoading: isAddingActivity }] = useAddCompanyActivityMutation();

  const handleOpenDetail = (profile: CompanyExhibitionProfileItem) => {
    setSelectedProfile(profile);
    setIsDetailModalOpen(true);
  };

  const handleAddProductSubmit = async () => {
    if (!selectedProfile || !newProduct.name) {
      toast.error("Product name is required");
      return;
    }
    try {
      await addProduct({
        company_profile_id: selectedProfile.id,
        ...newProduct,
      }).unwrap();
      toast.success("Promoted product added to company showcase");
      setIsAddProductOpen(false);
      setNewProduct({ name: "", category: "Machinery & Equipment", description: "", promotional_info: "" });
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to add product");
    }
  };

  const handleAddActivitySubmit = async () => {
    if (!selectedProfile || !selectedEventId || !newActivity.title || !newActivity.event_day_id) {
      toast.error("Please fill in activity title and select an event day");
      return;
    }
    try {
      await addActivity({
        event_id: selectedEventId,
        company_profile_id: selectedProfile.id,
        ...newActivity,
      }).unwrap();
      toast.success("Company demo / activity scheduled");
      setIsAddActivityOpen(false);
      setNewActivity({
        title: "",
        event_day_id: eventDays[0]?.id || "",
        activity_type: "PRODUCT_DEMO",
        start_time: "10:00",
        end_time: "11:00",
        location: "Exhibition Booth",
        description: "",
      });
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to schedule activity");
    }
  };

  const columns: ColumnDef<CompanyExhibitionProfileItem, any>[] = [
    {
      accessorKey: "company_name",
      header: "Exhibitor Company",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gray-100 border flex items-center justify-center font-bold text-gray-700 overflow-hidden flex-shrink-0">
              {item.logo_url ? (
                <img src={item.logo_url} alt={item.company_name} className="w-full h-full object-contain" />
              ) : (
                item.company_name.substring(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="font-bold text-gray-900 leading-snug">{item.company_name}</div>
              <div className="text-xs text-gray-500">{item.country || "Ethiopia"} · {item.business_category}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "booth",
      header: "Exhibition Booth",
      cell: ({ row }) => {
        const alloc = row.original.registration?.exhibitionAllocation;
        const slot = alloc?.slot;
        if (!slot) {
          return <span className="text-xs text-amber-600 italic">Not yet allocated</span>;
        }
        return (
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-gray-900 font-mono flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-gray-100 border text-[#b88f14] font-extrabold">
                {slot.slot_code}
              </span>
              <span>{slot.slot_name}</span>
            </div>
            <div className="text-gray-500">{slot.area?.name || "Main Pavilion"}</div>
          </div>
        );
      },
    },
    {
      accessorKey: "showcase",
      header: "Showcase Content",
      cell: ({ row }) => {
        const productsCount = row.original.products?.length || 0;
        const activitiesCount = row.original.activities?.length || 0;
        return (
          <div className="text-xs flex items-center gap-3">
            <span className="flex items-center gap-1 text-gray-700 font-medium">
              <Package className="w-3.5 h-3.5 text-[#b88f14]" />
              {productsCount} Products
            </span>
            <span className="flex items-center gap-1 text-gray-700 font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#b88f14]" />
              {activitiesCount} Activities
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.publication_status;
        return (
          <Badge className={status === "APPROVED" ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"}>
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
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs font-semibold hover:border-[#b88f14] hover:text-[#b88f14]"
            onClick={() => handleOpenDetail(item)}
          >
            <Eye className="w-3.5 h-3.5 mr-1" />
            Manage Showcase
          </Button>
        );
      },
    },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Top Event Selector */}
      <div className="bg-[#18181b] border border-amber-900/40 rounded-xl p-5 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-amber-200/70 font-bold">Company Showcase Management</div>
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
            <div className="text-xs font-medium text-amber-200/70">Participating Exhibitors</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">{profiles.length}</div>
          </div>
          <Building2 className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-emerald-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-200/70">Promoted Products & Tech</div>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {profiles.reduce((acc, p) => acc + (p.products?.length || 0), 0)}
            </div>
          </div>
          <Package className="w-8 h-8 text-emerald-500" />
        </div>
        <div className="bg-[#18181b] border border-blue-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-200/70">Scheduled Presentations</div>
            <div className="text-3xl font-extrabold text-blue-400 mt-1">
              {profiles.reduce((acc, p) => acc + (p.activities?.length || 0), 0)}
            </div>
          </div>
          <Clock className="w-8 h-8 text-blue-400" />
        </div>
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Live Digital Showcases</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">
              {profiles.filter((p) => p.publication_status === "APPROVED").length}
            </div>
          </div>
          <Sparkles className="w-8 h-8 text-[#b88f14]" />
        </div>
      </div>

      <TableLayout
        title="Company Exhibition Profiles & Showcases"
        description="Review approved company profiles, managed promoted products, and scheduled booth demonstrations."
      >
        <div className="w-full">
          <DataTable
            columns={columns}
            data={profiles}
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

      {/* Manage Showcase Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#b88f14]" />
              {selectedProfile?.company_name} – Exhibition Showcase
            </DialogTitle>
          </DialogHeader>

          {selectedProfile && (
            <Tabs defaultValue="products" className="w-full mt-2">
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="products">Promoted Products ({selectedProfile.products?.length || 0})</TabsTrigger>
                <TabsTrigger value="activities">Activity Schedule ({selectedProfile.activities?.length || 0})</TabsTrigger>
                <TabsTrigger value="overview">Profile & Booth Details</TabsTrigger>
              </TabsList>

              {/* TAB 1: PROMOTED PRODUCTS */}
              <TabsContent value="products" className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="text-xs text-gray-500">Products and services exhibited by this company:</div>
                  <Button
                    size="sm"
                    className="text-xs bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
                    onClick={() => setIsAddProductOpen(true)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add Product
                  </Button>
                </div>

                {isAddProductOpen && (
                  <div className="p-4 border rounded-xl bg-gray-50 space-y-3">
                    <div className="font-bold text-sm text-gray-900">Add Product to Showcase</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Product Name *</Label>
                        <Input
                          value={newProduct.name}
                          onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                          placeholder="e.g. Gravity Separation Plant"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Category</Label>
                        <Input
                          value={newProduct.category}
                          onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                          placeholder="Machinery, Tech, Services"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Description</Label>
                      <Textarea
                        rows={2}
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        placeholder="Specifications and performance details..."
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setIsAddProductOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#b88f14] text-black font-bold"
                        onClick={handleAddProductSubmit}
                        disabled={isAddingProduct}
                      >
                        {isAddingProduct ? "Saving..." : "Save Product"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {(!selectedProfile.products || selectedProfile.products.length === 0) ? (
                    <div className="p-6 text-center text-xs text-[#9CA3AF] italic border border-dashed border-[rgba(212,175,55,0.25)] rounded-xl">
                      No promoted products added yet. Click &quot;Add Product&quot; above.
                    </div>
                  ) : (
                    selectedProfile.products.map((prod) => (
                      <div key={prod.id} className="p-3 border border-[rgba(212,175,55,0.25)] rounded-xl bg-[#07101E] text-white flex justify-between items-start">
                        <div>
                          <div className="font-bold text-sm text-white">{prod.name}</div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[rgba(212,175,55,0.15)] text-[#F0D77A] border border-[rgba(212,175,55,0.3)]">
                            {prod.category}
                          </span>
                          <p className="text-xs text-[#9CA3AF] mt-1">{prod.description}</p>
                        </div>
                        <Badge variant="outline" className="text-emerald-300 border-emerald-500/30 bg-emerald-500/10 text-[10px]">
                          Approved
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* TAB 2: SCHEDULED ACTIVITIES */}
              <TabsContent value="activities" className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="text-xs text-gray-500">Live presentations, demos, and B2B meetings:</div>
                  <Button
                    size="sm"
                    className="text-xs bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
                    onClick={() => {
                      setNewActivity({
                        title: "",
                        event_day_id: eventDays[0]?.id || "",
                        activity_type: "PRODUCT_DEMO",
                        start_time: "10:00",
                        end_time: "11:00",
                        location: "Exhibition Booth",
                        description: "",
                      });
                      setIsAddActivityOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Schedule Activity
                  </Button>
                </div>

                {isAddActivityOpen && (
                  <div className="p-4 border rounded-xl bg-gray-50 space-y-3">
                    <div className="font-bold text-sm text-gray-900">Schedule Company Presentation / Demo</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Activity Title *</Label>
                        <Input
                          value={newActivity.title}
                          onChange={(e) => setNewActivity({ ...newActivity, title: e.target.value })}
                          placeholder="e.g. Live Core Analyzer Demonstration"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Event Day *</Label>
                        <Select
                          value={newActivity.event_day_id}
                          onValueChange={(val) => setNewActivity({ ...newActivity, event_day_id: val })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose Day..." />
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
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label>Start Time</Label>
                        <Input
                          value={newActivity.start_time}
                          onChange={(e) => setNewActivity({ ...newActivity, start_time: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>End Time</Label>
                        <Input
                          value={newActivity.end_time}
                          onChange={(e) => setNewActivity({ ...newActivity, end_time: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Location</Label>
                        <Input
                          value={newActivity.location}
                          onChange={(e) => setNewActivity({ ...newActivity, location: e.target.value })}
                          placeholder="Booth A-012"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setIsAddActivityOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#b88f14] text-black font-bold"
                        onClick={handleAddActivitySubmit}
                        disabled={isAddingActivity}
                      >
                        {isAddingActivity ? "Scheduling..." : "Save Activity"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {(!selectedProfile.activities || selectedProfile.activities.length === 0) ? (
                    <div className="p-6 text-center text-xs text-[#9CA3AF] italic border border-dashed border-[rgba(212,175,55,0.25)] rounded-xl">
                      No scheduled presentations yet. Click &quot;Schedule Activity&quot; above.
                    </div>
                  ) : (
                    selectedProfile.activities.map((act) => (
                      <div key={act.id} className="p-3 border border-[rgba(212,175,55,0.25)] rounded-xl bg-[#07101E] text-white flex justify-between items-center">
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-white">{act.title}</div>
                          <div className="text-xs text-[#9CA3AF] flex items-center gap-2">
                            <span className="flex items-center gap-1 font-semibold text-[#F0D77A]">
                              <Clock className="w-3 h-3" />
                              {act.start_time} – {act.end_time}
                            </span>
                            <span>·</span>
                            <span>{act.location}</span>
                            <span>·</span>
                            <span>{act.day?.title || "Event Day"}</span>
                          </div>
                        </div>
                        <Badge variant="outline" className="border-blue-500/30 text-blue-300 bg-blue-500/10 text-[10px]">
                          Scheduled
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* TAB 3: OVERVIEW & BOOTH INFO */}
              <TabsContent value="overview" className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-xl border space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-gray-500 block">Company Name:</span>
                      <span className="font-bold text-gray-900">{selectedProfile.company_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Assigned Booth Slot:</span>
                      <span className="font-bold font-mono text-[#b88f14]">
                        {selectedProfile.registration?.exhibitionAllocation?.slot?.slot_code || "Not allocated"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Business Category:</span>
                      <span className="font-semibold text-gray-800">{selectedProfile.business_category}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Country:</span>
                      <span className="font-semibold text-gray-800">{selectedProfile.country}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Contact Email:</span>
                      <span className="font-semibold text-gray-800">{selectedProfile.email || "—"}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Exhibitor QR Token:</span>
                      <span className="font-mono font-bold text-gray-900">{selectedProfile.qr_code_token || "—"}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t text-xs">
                    <span className="text-gray-500 block mb-1">Company Description:</span>
                    <p className="text-gray-700">{selectedProfile.description || "No description provided."}</p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsDetailModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

