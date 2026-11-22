"use strict";
"use client";

import React, { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetSponsorshipLevelsQuery,
  useCreateSponsorshipLevelMutation,
  useUpdateSponsorshipLevelMutation,
  useUpdateSponsorshipLevelStatusMutation,
  useDuplicateSponsorshipLevelMutation,
  useDeleteSponsorshipLevelMutation,
  useReorderSponsorshipLevelsMutation,
} from "@/redux/api/sponsorshipApi";
import { SponsorshipLevel, SponsorshipBenefit } from "@/redux/types/sponsorship";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import {
  Award,
  Crown,
  Plus,
  Edit,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Sparkles,
  Check,
  X,
  Loader2,
  ExternalLink,
  DollarSign,
  Users,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { toast } from "react-toastify";
import { Link } from "@/i18n/navigation";

const AVAILABLE_ICONS = [
  "Award",
  "Crown",
  "Gem",
  "Shield",
  "Star",
  "Briefcase",
  "Building2",
  "Users",
  "Globe",
  "Zap",
  "Tag",
  "FileText",
];

const CURRENCIES = ["ETB", "USD", "EUR", "GBP"];

export default function SponsorshipLevelsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<SponsorshipLevel | null>(null);

  // Form states for Create / Edit
  const [activeTab, setActiveTab] = useState<"general" | "pricing" | "benefits" | "availability">("general");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [detailedDesc, setDetailedDesc] = useState("");
  const [icon, setIcon] = useState("Award");
  const [badgeText, setBadgeText] = useState("");
  const [colorScheme, setColorScheme] = useState("gold");
  const [amount, setAmount] = useState<string>("1000000");
  const [currency, setCurrency] = useState("ETB");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [depositAmount, setDepositAmount] = useState<string>("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED">("DRAFT");
  const [openingDate, setOpeningDate] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [capacity, setCapacity] = useState<string>("");

  // Dynamic benefits list
  const [benefitsList, setBenefitsList] = useState<Array<{ title: string; description: string }>>([]);
  const [newBenefitTitle, setNewBenefitTitle] = useState("");
  const [newBenefitDesc, setNewBenefitDesc] = useState("");

  const { data: levelsData, isLoading, refetch } = useGetSponsorshipLevelsQuery({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    page: pageIndex + 1,
    limit: pageSize,
  });

  const handlePagination = (newPageIndex: number, newPageSize?: number) => {
    setPageIndex(newPageIndex);
    if (newPageSize) setPageSize(newPageSize);
  };

  const [createLevel, { isLoading: isCreating }] = useCreateSponsorshipLevelMutation();
  const [updateLevel, { isLoading: isUpdating }] = useUpdateSponsorshipLevelMutation();
  const [updateStatus] = useUpdateSponsorshipLevelStatusMutation();
  const [duplicateLevel] = useDuplicateSponsorshipLevelMutation();
  const [deleteLevel] = useDeleteSponsorshipLevelMutation();
  const [reorderLevels] = useReorderSponsorshipLevelsMutation();

  const levels = levelsData?.data || [];
  const pagination = levelsData?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 };

  // Calculate high-level stats
  const totalLevels = pagination.total || levels.length;
  const publishedCount = levels.filter((l) => l.status === "PUBLISHED").length;
  const totalActiveApps = levels.reduce((sum, l) => sum + (l.active_application_count || 0), 0);
  const totalCommittedValue = levels.reduce((sum, l) => sum + (Number(l.amount) * (l.active_application_count || 0)), 0);

  const handleOpenCreateModal = () => {
    setEditingLevel(null);
    setName("");
    setSlug("");
    setDescription("");
    setDetailedDesc("");
    setIcon("Award");
    setBadgeText("");
    setColorScheme("gold");
    setAmount("3000000");
    setCurrency("ETB");
    setPaymentTerms("50% deposit upon contract confirmation; remaining 50% 30 days prior to event.");
    setDepositAmount("");
    setDisplayOrder(levels.length + 1);
    setIsFeatured(false);
    setStatus("DRAFT");
    setOpeningDate("");
    setClosingDate("");
    setCapacity("");
    setBenefitsList([
      { title: "Prime exhibition space", description: "Dedicated booth footprint at summit pavilion" },
      { title: "Main-stage branding & logo placement", description: "Recognized on all summit collateral" },
      { title: "VIP gala dinner access", description: "Reserved executive seating" },
    ]);
    setActiveTab("general");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (lvl: SponsorshipLevel) => {
    setEditingLevel(lvl);
    setName(lvl.name);
    setSlug(lvl.slug);
    setDescription(lvl.description || "");
    setDetailedDesc(lvl.detailed_description || "");
    setIcon(lvl.icon || "Award");
    setBadgeText(lvl.badge_text || "");
    setColorScheme(lvl.color_scheme || "gold");
    setAmount(String(lvl.amount || 0));
    setCurrency(lvl.currency || "ETB");
    setPaymentTerms(lvl.payment_terms || "");
    setDepositAmount(lvl.deposit_amount ? String(lvl.deposit_amount) : "");
    setDisplayOrder(lvl.display_order || 1);
    setIsFeatured(!!lvl.is_featured);
    setStatus(lvl.status);
    setOpeningDate(lvl.opening_date ? lvl.opening_date.slice(0, 10) : "");
    setClosingDate(lvl.closing_date ? lvl.closing_date.slice(0, 10) : "");
    setCapacity(lvl.capacity ? String(lvl.capacity) : "");
    setBenefitsList(
      (lvl.benefits || []).map((b) => ({
        title: b.title,
        description: b.description || "",
      }))
    );
    setActiveTab("general");
    setIsModalOpen(true);
  };

  const handleAddBenefit = () => {
    if (!newBenefitTitle.trim()) return;
    setBenefitsList([...benefitsList, { title: newBenefitTitle.trim(), description: newBenefitDesc.trim() }]);
    setNewBenefitTitle("");
    setNewBenefitDesc("");
  };

  const handleRemoveBenefit = (index: number) => {
    setBenefitsList(benefitsList.filter((_, idx) => idx !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a sponsorship level name");
      return;
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || undefined,
      detailed_description: detailedDesc.trim() || undefined,
      icon,
      badge_text: badgeText.trim() || undefined,
      color_scheme: colorScheme,
      amount: parseFloat(amount) || 0,
      currency,
      payment_terms: paymentTerms.trim() || undefined,
      deposit_amount: depositAmount ? parseFloat(depositAmount) : undefined,
      display_order: displayOrder,
      is_featured: isFeatured,
      status,
      opening_date: openingDate ? new Date(openingDate).toISOString() : null,
      closing_date: closingDate ? new Date(closingDate).toISOString() : null,
      capacity: capacity ? parseInt(capacity) : null,
      benefits: benefitsList,
    };

    try {
      if (editingLevel) {
        await updateLevel({ id: editingLevel.id, ...payload }).unwrap();
        toast.success("Sponsorship level updated successfully");
      } else {
        await createLevel(payload).unwrap();
        toast.success("Sponsorship level created successfully");
      }
      setIsModalOpen(false);
      refetch();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || "Failed to save sponsorship level");
    }
  };

  const handleToggleStatus = async (lvl: SponsorshipLevel) => {
    const nextStatus = lvl.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED";
    try {
      await updateStatus({ id: lvl.id, status: nextStatus }).unwrap();
      toast.success(`Level status updated to ${nextStatus}`);
      refetch();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateLevel(id).unwrap();
      toast.success("Sponsorship level duplicated");
      refetch();
    } catch {
      toast.error("Failed to duplicate level");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete or archive this sponsorship level?")) return;
    try {
      const res = await deleteLevel(id).unwrap();
      toast.success(res.message || "Sponsorship level deleted");
      refetch();
    } catch {
      toast.error("Failed to delete level");
    }
  };

  const handleMoveOrder = async (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= levels.length) return;

    const cur = levels[index];
    const target = levels[targetIdx];

    try {
      await reorderLevels([
        { id: cur.id, display_order: targetIdx + 1 },
        { id: target.id, display_order: index + 1 },
      ]).unwrap();
      refetch();
    } catch {
      toast.error("Failed to reorder levels");
    }
  };

  // Table Columns Definition
  const columns = useMemo<ColumnDef<SponsorshipLevel>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        cell: ({ row }) => {
          const idx = row.index;
          return (
            <div className="flex items-center gap-1">
              <span className="font-mono text-xs font-bold text-slate-500 w-5 text-center">
                {row.original.display_order}
              </span>
              <div className="flex flex-col">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveOrder(idx, "up")}
                  className="text-slate-500 hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed p-0.5 cursor-pointer"
                  title="Move Up"
                >
                  <MoveUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === levels.length - 1}
                  onClick={() => handleMoveOrder(idx, "down")}
                  className="text-slate-500 hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed p-0.5 cursor-pointer"
                  title="Move Down"
                >
                  <MoveDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        },
      },
      {
        id: "name",
        header: "Sponsorship Level",
        cell: ({ row }) => {
          const lvl = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-golden-deep flex items-center justify-center shrink-0 border border-amber-200/50">
                <DynamicIcon name={lvl.icon || "Award"} className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{lvl.name}</span>
                  {lvl.is_featured && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      <Sparkles className="w-2.5 h-2.5" />
                      Featured
                    </span>
                  )}
                  {lvl.badge_text && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {lvl.badge_text}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 font-mono mt-0.5">slug: {lvl.slug}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: "pricing",
        header: "Required Payment",
        cell: ({ row }) => {
          const lvl = row.original;
          return (
            <div>
              <div className="font-bold text-slate-700 text-sm tabular-nums">
                {lvl.currency} {Number(lvl.amount).toLocaleString()}
              </div>
              {lvl.payment_terms && (
                <div className="text-[11px] text-slate-500 truncate max-w-xs" title={lvl.payment_terms}>
                  {lvl.payment_terms}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "benefits",
        header: "Benefits",
        cell: ({ row }) => {
          const count = row.original.benefits_count || row.original.benefits?.length || 0;
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              <Award className="w-3.5 h-3.5" />
              {count} {count === 1 ? "Privilege" : "Privileges"}
            </span>
          );
        },
      },
      {
        id: "applications",
        header: "Applications / Limit",
        cell: ({ row }) => {
          const lvl = row.original;
          const apps = lvl.active_application_count || 0;
          const cap = lvl.capacity;
          return (
            <div>
              <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-500" />
                <span>{apps} Enrolled</span>
                {cap ? <span className="text-slate-500 font-normal">/ max {cap}</span> : <span className="text-slate-500 font-normal">(Unlimited)</span>}
              </div>
              {cap && apps >= cap && (
                <span className="text-[10px] font-bold text-red-600 uppercase">
                  Capacity Reached
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => {
          const s = row.original.status;
          const colorMap: Record<string, string> = {
            PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
            DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
            UNPUBLISHED: "bg-amber-50 text-amber-700 border-amber-200",
            ARCHIVED: "bg-rose-50 text-rose-700 border-rose-200",
          };
          return (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                colorMap[s] || "bg-slate-100 text-slate-700"
              }`}
            >
              {s}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const lvl = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => handleToggleStatus(lvl)}
                className={`p-2 rounded-lg transition cursor-pointer ${
                  lvl.status === "PUBLISHED"
                    ? "text-green-700 hover:bg-emerald-50"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
                title={lvl.status === "PUBLISHED" ? "Unpublish Level" : "Publish Level"}
              >
                {lvl.status === "PUBLISHED" ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => handleOpenEditModal(lvl)}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                title="Edit Level Configuration"
              >
                <Edit className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleDuplicate(lvl.id)}
                className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                title="Duplicate Level"
              >
                <Copy className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleDelete(lvl.id)}
                className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                title="Delete or Archive Level"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        },
      },
    ],
    [levels]
  );

  return (
    <div className="w-full space-y-4">
      {/* Top Header & Overview KPI Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-golden-deep bg-amber-50 px-3 py-1 rounded-full mb-1">
            <Crown className="w-3.5 h-3.5" />
            Sponsorship Management
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-700">
            Sponsorship Levels
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure dynamic sponsorship packages, authoritative pricing, privileges, and publication availability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/sponsor"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-background text-slate-900 hover:bg-slate-50 hover:border-slate-400 text-sm font-semibold shadow-sm transition"
          >
            <ExternalLink className="w-4 h-4 text-primary" />
            View Public Page
          </Link>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold border border-border transition cursor-pointer bg-primary hover:bg-primary/90"
          >
            <Plus className="w-4 h-4 text-slate-900" />
            Create Sponsorship Level
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Packages</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{totalLevels}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-border text-primary flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Published Packages</div>
            <div className="text-2xl font-bold text-green-800 mt-1">{publishedCount}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-green-100 border border-green-200 text-green-800 flex items-center justify-center">
            <Eye className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Enrolled Sponsors</div>
            <div className="text-2xl font-bold text-sky-700 mt-1">{totalActiveApps}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Committed Value</div>
            <div className="text-xl sm:text-2xl font-bold text-primary mt-1">
              ETB {Number(totalCommittedValue).toLocaleString()}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-border text-primary flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Table Layout */}
      <TableLayout
        title="Configured Sponsorship Levels"
        description="Public visitors select these packages before completing sponsorship registration."
      >
        <div className="p-4 bg-card border-b border-border flex flex-wrap gap-3 items-center justify-between">
          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="Search packages by name, slug..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIndex(0);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPageIndex(0);
              }}
              className="px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-card text-slate-900 outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="UNPUBLISHED">Unpublished</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns as ColumnDef<any, any>[]}
          data={levels}
          isLoading={isLoading}
          totalPageCount={Math.max(1, pagination.totalPages)}
          handlePagination={handlePagination}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
        />
      </TableLayout>

      {/* Create / Edit Sponsorship Level Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card rounded-xl border border-border w-full max-w-4xl overflow-hidden my-8 text-slate-900 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-border text-slate-900 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-xs text-primary font-medium">
                  {editingLevel ? "Edit Configuration" : "New Sponsorship Package"}
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingLevel ? editingLevel.name : "Create Sponsorship Level"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-100 text-slate-900 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-border bg-card px-6 pt-3 gap-2 overflow-x-auto">
              {[
                { id: "general", label: "General & Identity" },
                { id: "pricing", label: "Payment & Pricing" },
                { id: "benefits", label: `Benefits (${benefitsList.length})` },
                { id: "availability", label: "Availability & Settings" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? "text-white bg-primary hover:bg-primary/90"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Body */}
            <form onSubmit={handleSave} className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* TAB 1: GENERAL INFORMATION */}
              {activeTab === "general" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Package Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Platinum Sponsor, Diamond Summit Partner"
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Custom Slug (optional)
                      </label>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="e.g. platinum-sponsor"
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-primary mb-1.5">
                      Short Description (Card Teaser)
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Maximum brand dominance with main-stage keynote slot and VIP access."
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-primary mb-1.5">
                      Detailed Description & Overview
                    </label>
                    <textarea
                      rows={3}
                      value={detailedDesc}
                      onChange={(e) => setDetailedDesc(e.target.value)}
                      placeholder="Comprehensive overview of package positioning, executive benefits, and branding deliverables..."
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Icon Symbol
                      </label>
                      <select
                        value={icon}
                        onChange={(e) => setIcon(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border text-sm bg-card text-slate-900 outline-none cursor-pointer"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Badge Text (e.g. Top Tier)
                      </label>
                      <input
                        type="text"
                        value={badgeText}
                        onChange={(e) => setBadgeText(e.target.value)}
                        placeholder="Most Popular, Exclusive..."
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                      />
                    </div>

                    <div className="flex items-center pt-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isFeatured}
                          onChange={(e) => setIsFeatured(e.target.checked)}
                          className="w-4 h-4 text-primary rounded focus:ring-ring/50"
                        />
                        <span className="text-xs font-medium text-slate-900">
                          Highlight as Featured
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRICING & PAYMENT */}
              {activeTab === "pricing" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Required Sponsorship Amount *
                      </label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="any"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="5000000"
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm font-bold focus:border-ring outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Currency *
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border text-sm bg-card text-slate-900 font-bold outline-none cursor-pointer"
                      >
                        {CURRENCIES.map((cur) => (
                          <option key={cur} value={cur}>
                            {cur}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-primary mb-1.5">
                      Deposit Amount (Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="2500000"
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-primary mb-1.5">
                      Payment Terms & Instructions
                    </label>
                    <textarea
                      rows={3}
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      placeholder="e.g. 50% deposit payable upon contract signing; remaining 50% due 30 days prior to expo opening."
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none resize-none"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: BENEFITS LIST */}
              {activeTab === "benefits" && (
                <div className="space-y-5">
                  <div className="bg-card border border-border p-4 rounded-xl space-y-3">
                    <div className="text-xs font-medium text-primary">
                      Add New Privilege / Inclusions
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Privilege title (e.g. Keynote speaking slot)"
                        value={newBenefitTitle}
                        onChange={(e) => setNewBenefitTitle(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs focus:border-ring outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Brief detail or deliverable specification..."
                        value={newBenefitDesc}
                        onChange={(e) => setNewBenefitDesc(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs focus:border-ring outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddBenefit}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-white text-xs font-bold transition cursor-pointer bg-primary hover:bg-primary/90"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Package
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-500">Configured Privileges:</div>
                    {benefitsList.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-border rounded-xl text-xs text-slate-500">
                        No privileges added yet. Add privileges above to display them on the card.
                      </div>
                    ) : (
                      benefitsList.map((b, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-xl bg-card border border-border shadow-sm"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="w-5 h-5 rounded-full bg-green-100 text-green-800 flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                            <div>
                              <div className="text-xs font-bold text-slate-900">{b.title}</div>
                              {b.description && <div className="text-[11px] text-slate-500">{b.description}</div>}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveBenefit(idx)}
                            className="p-1 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: AVAILABILITY & SETTINGS */}
              {activeTab === "availability" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Publication Status *
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as any)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border text-sm font-semibold bg-card text-slate-900 outline-none cursor-pointer"
                      >
                        <option value="PUBLISHED">PUBLISHED (Visible to Public)</option>
                        <option value="DRAFT">DRAFT (Internal only)</option>
                        <option value="UNPUBLISHED">UNPUBLISHED (Temporarily hidden)</option>
                        <option value="ARCHIVED">ARCHIVED (Closed)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={displayOrder}
                        onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 1)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Opening Date
                      </label>
                      <input
                        type="date"
                        value={openingDate}
                        onChange={(e) => setOpeningDate(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 text-xs focus:border-ring outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Closing Date
                      </label>
                      <input
                        type="date"
                        value={closingDate}
                        onChange={(e) => setClosingDate(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 text-xs focus:border-ring outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-primary mb-1.5">
                        Max Capacity (Limit)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        placeholder="e.g. 5 sponsors max"
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-xs focus:border-ring outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer Actions */}
              <div className="pt-4 border-t border-border flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-border bg-card text-slate-600 font-semibold text-xs hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isCreating || isUpdating}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-semibold text-xs border border-border transition disabled:opacity-50 cursor-pointer bg-primary hover:bg-primary/90"
                  >
                    {(isCreating || isUpdating) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {editingLevel ? "Update Sponsorship Level" : "Create Sponsorship Level"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
