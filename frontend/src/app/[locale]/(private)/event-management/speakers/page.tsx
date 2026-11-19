"use strict";
"use client";

import React, { useState } from "react";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetAdminSpeakersQuery,
  useCreateAdminSpeakerMutation,
  useUpdateAdminSpeakerMutation,
  useDeleteAdminSpeakerMutation,
} from "@/redux/api/eventManagementApi";
import type { SpeakerItem } from "@/redux/types/eventManagement";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Mic,
  Star,
  Globe,
  Award,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminSpeakersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerItem | null>(null);

  const [formData, setFormData] = useState<Partial<SpeakerItem> & { expertise_text: string }>({
    name: "",
    photo_url: "",
    job_title: "",
    organization: "",
    biography: "",
    country: "Ethiopia",
    email: "",
    linkedin_url: "",
    twitter_url: "",
    website_url: "",
    category: "Keynote Speaker",
    is_featured: false,
    display_order: 1,
    status: "ACTIVE",
    expertise_text: "",
  });

  const { data: response, isLoading } = useGetAdminSpeakersQuery({
    page,
    limit: pageSize,
    search: search || undefined,
    category: categoryFilter !== "ALL" ? categoryFilter : undefined,
  });

  const speakers = response?.data || [];
  const totalPages = response?.meta?.totalPages || 1;

  const [createSpeaker, { isLoading: isCreating }] = useCreateAdminSpeakerMutation();
  const [updateSpeaker, { isLoading: isUpdating }] = useUpdateAdminSpeakerMutation();
  const [deleteSpeaker] = useDeleteAdminSpeakerMutation();

  const handleOpenCreate = () => {
    setSelectedSpeaker(null);
    setFormData({
      name: "",
      photo_url: "",
      job_title: "",
      organization: "",
      biography: "",
      country: "Ethiopia",
      email: "",
      linkedin_url: "",
      twitter_url: "",
      website_url: "",
      category: "Keynote Speaker",
      is_featured: false,
      display_order: 1,
      status: "ACTIVE",
      expertise_text: "Mining Policy, Sustainable Extraction",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (spk: SpeakerItem) => {
    setSelectedSpeaker(spk);
    setFormData({
      ...spk,
      expertise_text: spk.expertise_areas ? spk.expertise_areas.join(", ") : "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Speaker name is required");
      return;
    }

    const expertiseList = formData.expertise_text
      ? formData.expertise_text.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const payload = {
      ...formData,
      expertise_areas: expertiseList,
    };

    try {
      if (selectedSpeaker) {
        await updateSpeaker({ id: selectedSpeaker.id, data: payload }).unwrap();
        toast.success("Speaker profile updated successfully");
      } else {
        await createSpeaker(payload).unwrap();
        toast.success("Speaker profile created successfully");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to save speaker");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to remove this speaker?")) {
      try {
        await deleteSpeaker(id).unwrap();
        toast.success("Speaker removed");
      } catch (err: any) {
        toast.error(err?.data?.message || "Failed to remove speaker");
      }
    }
  };

  const columns: ColumnDef<SpeakerItem, any>[] = [
    {
      accessorKey: "name",
      header: "Speaker",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border">
              {item.photo_url ? (
                <img src={item.photo_url} alt={item.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-gray-500">
                  {item.name.charAt(0)}
                </div>
              )}
            </div>
            <div>
              <div className="font-bold text-gray-900 flex items-center gap-1.5">
                {item.name}
                {item.is_featured && <Star className="w-3.5 h-3.5 text-[#b88f14] fill-[#b88f14]" />}
              </div>
              <div className="text-xs text-gray-500">{item.country || "Ethiopia"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Position & Organization",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-gray-800">{item.job_title || "—"}</div>
            <div className="text-gray-500">{item.organization || "Independent"}</div>
          </div>
        );
      },
    },
    {
      accessorKey: "category",
      header: "Role / Category",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <Badge variant="outline" className="border-[#b88f14]/40 text-[#b88f14] bg-[#b88f14]/10 text-xs font-semibold">
            {item.category}
          </Badge>
        );
      },
    },
    {
      accessorKey: "programs",
      header: "Scheduled Sessions",
      cell: ({ row }) => {
        const count = row.original.programs?.length || 0;
        return (
          <span className="text-xs font-semibold text-gray-700 flex items-center gap-1">
            <Mic className="w-3.5 h-3.5 text-[#b88f14]" />
            {count} {count === 1 ? "Session" : "Sessions"}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.original.status === "ACTIVE";
        return (
          <Badge className={isActive ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-700"}>
            {row.original.status}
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
              className="h-8 text-xs hover:border-[#b88f14] hover:text-[#b88f14]"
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
    <div className="w-full space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Total Speakers</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">{speakers.length}</div>
          </div>
          <Users className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-emerald-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-200/70">Keynote Speakers</div>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {speakers.filter((s) => s.category === "Keynote Speaker").length}
            </div>
          </div>
          <Mic className="w-8 h-8 text-emerald-500" />
        </div>
        <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-amber-200/70">Featured VIPs</div>
            <div className="text-3xl font-extrabold text-[#d4af37] mt-1">
              {speakers.filter((s) => s.is_featured).length}
            </div>
          </div>
          <Star className="w-8 h-8 text-[#b88f14]" />
        </div>
        <div className="bg-[#18181b] border border-blue-900/30 rounded-xl p-5 text-white shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-200/70">Active Roster</div>
            <div className="text-3xl font-extrabold text-blue-400 mt-1">
              {speakers.filter((s) => s.status === "ACTIVE").length}
            </div>
          </div>
          <Sparkles className="w-8 h-8 text-blue-400" />
        </div>
      </div>

      <TableLayout
        title="Speakers, Moderators & Panelists"
        description="Manage distinguished keynote dignitaries, panelists, and moderators participating in MINTeX Expo programs."
        actions={[
          {
            label: "Add Speaker",
            icon: <Plus className="w-4 h-4 mr-1" />,
            onClick: handleOpenCreate,
          },
        ]}
      >
        <div className="w-full">
          <DataTable
            columns={columns}
            data={speakers}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Mic className="w-5 h-5 text-[#b88f14]" />
              {selectedSpeaker ? "Edit Speaker Profile" : "Register New Speaker"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Full Name *</Label>
                <Input
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Dr. Almaz Tadesse"
                />
              </div>
              <div className="space-y-1">
                <Label>Role / Category</Label>
                <Select
                  value={formData.category || "Keynote Speaker"}
                  onValueChange={(val) => setFormData({ ...formData, category: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Keynote Speaker">Keynote Speaker</SelectItem>
                    <SelectItem value="Panelist">Panelist</SelectItem>
                    <SelectItem value="Moderator">Moderator</SelectItem>
                    <SelectItem value="Presenter">Presenter</SelectItem>
                    <SelectItem value="Industry Expert">Industry Expert</SelectItem>
                    <SelectItem value="Guest Speaker">Guest Speaker</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Job Title</Label>
                <Input
                  value={formData.job_title || ""}
                  onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  placeholder="e.g. State Minister of Mining"
                />
              </div>
              <div className="space-y-1">
                <Label>Organization / Company</Label>
                <Input
                  value={formData.organization || ""}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  placeholder="e.g. Ministry of Mines of Ethiopia"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Country</Label>
                <Input
                  value={formData.country || ""}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="e.g. Ethiopia"
                />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="speaker@example.com"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Photo URL</Label>
              <Input
                value={formData.photo_url || ""}
                onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-1">
              <Label>Areas of Expertise (comma-separated)</Label>
              <Input
                value={formData.expertise_text || ""}
                onChange={(e) => setFormData({ ...formData, expertise_text: e.target.value })}
                placeholder="Mineral Policy, Sustainable Mining, Battery Metals"
              />
            </div>

            <div className="space-y-1">
              <Label>Biography</Label>
              <Textarea
                rows={3}
                value={formData.biography || ""}
                onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                placeholder="Professional background, career highlights, and publications..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>LinkedIn URL</Label>
                <Input
                  value={formData.linkedin_url || ""}
                  onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              <div className="space-y-1">
                <Label>Website URL</Label>
                <Input
                  value={formData.website_url || ""}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <div>
                <div className="font-semibold text-sm text-gray-900">Featured Speaker</div>
                <div className="text-xs text-gray-500">Highlight this speaker on the summit landing page</div>
              </div>
              <Switch
                checked={formData.is_featured}
                onCheckedChange={(val) => setFormData({ ...formData, is_featured: val })}
              />
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#b88f14] hover:bg-[#9a7610] text-black font-bold"
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
            >
              {isCreating || isUpdating ? "Saving..." : selectedSpeaker ? "Save Changes" : "Register Speaker"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
