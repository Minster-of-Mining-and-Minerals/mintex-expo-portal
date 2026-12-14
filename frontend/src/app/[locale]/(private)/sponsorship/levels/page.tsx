"use strict";
"use client";

import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { AdminDialog, DialogActions, DialogTabs } from "@/components/common/AdminDialog";
import { confirmDialog } from "@/components/common/confirm-dialog";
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
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import {
  Award,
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
  ExternalLink,
  DollarSign,
  Users,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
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
    if (!(await confirmDialog({ title: "Delete or archive this sponsorship level?", description: "A level that already has applications is archived instead of deleted.", confirmLabel: "Delete or archive", destructive: true }))) return;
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
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      <Sparkles className="w-2.5 h-2.5" />
                      Featured
                    </span>
                  )}
                  {lvl.badge_text && (
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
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
                <div className="text-xs text-slate-500 truncate max-w-xs" title={lvl.payment_terms}>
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
                <span className="text-xs font-bold text-red-600 uppercase">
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
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${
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
      <PageHeader
        title="Sponsorship Levels"
        description="Configure dynamic sponsorship packages, authoritative pricing, privileges, and publication availability."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/sponsor" target="_blank">
                <ExternalLink />
                View Public Page
              </Link>
            </Button>
            <Button onClick={handleOpenCreateModal}>
              <Plus />
              Create Sponsorship Level
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Packages" value={totalLevels} icon={Award} />

        <KpiTile label="Published Packages" value={publishedCount} icon={Eye} tone="success" />

        <KpiTile label="Enrolled Sponsors" value={totalActiveApps} icon={Users} tone="info" />

        <KpiTile label="Committed Value" value={<>ETB {Number(totalCommittedValue).toLocaleString()}</>} icon={DollarSign} />
      </div>

      {/* Main Table Layout */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-3 sm:p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Configured Sponsorship Levels</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Public visitors select these packages before completing sponsorship registration.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="w-full sm:w-72">
            <Input aria-label="Search packages by name, slug"
              type="text"
              placeholder="Search packages by name, slug..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIndex(0);
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <NativeSelect aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPageIndex(0);
              }}
            >
              <option value="">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="UNPUBLISHED">Unpublished</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </NativeSelect>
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
      </section>

      {/* Create / Edit Sponsorship Level Modal */}
      {isModalOpen && (
        <AdminDialog
          size="xl"
          title={editingLevel ? `Edit ${editingLevel.name}` : "Create Sponsorship Level"}
          onClose={() => setIsModalOpen(false)}
          toolbar={
            <DialogTabs
              label="Sponsorship level sections"
              value={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: "general", label: "General & Identity" },
                { id: "pricing", label: "Payment & Pricing" },
                { id: "benefits", label: `Benefits (${benefitsList.length})` },
                { id: "availability", label: "Availability & Settings" },
              ]}
            />
          }
        >
            <form onSubmit={handleSave} className="space-y-6">
              {/* TAB 1: GENERAL INFORMATION */}
              {activeTab === "general" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-package-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Package Name *
                      </label>
                      <Input id="f-package-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Platinum Sponsor, Diamond Summit Partner"
                      />
                    </div>

                    <div>
                      <label htmlFor="f-custom-slug" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Custom Slug (optional)
                      </label>
                      <Input id="f-custom-slug"
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="e.g. platinum-sponsor"
        className="font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="f-short-description" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Short Description (Card Teaser)
                    </label>
                    <Input id="f-short-description"
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Maximum brand dominance with main-stage keynote slot and VIP access."
                    />
                  </div>

                  <div>
                    <label htmlFor="f-detailed-description-overview" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Detailed Description & Overview
                    </label>
                    <Textarea id="f-detailed-description-overview"
                      rows={3}
                      value={detailedDesc}
                      onChange={(e) => setDetailedDesc(e.target.value)}
                      placeholder="Comprehensive overview of package positioning, executive benefits, and branding deliverables..."
        className="resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="f-icon-symbol" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Icon Symbol
                      </label>
                      <NativeSelect id="f-icon-symbol"
                        value={icon}
                        onChange={(e) => setIcon(e.target.value)}
        className="w-full"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>

                    <div>
                      <label htmlFor="f-badge-text" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Badge Text (e.g. Top Tier)
                      </label>
                      <Input id="f-badge-text"
                        type="text"
                        value={badgeText}
                        onChange={(e) => setBadgeText(e.target.value)}
                        placeholder="Most Popular, Exclusive..."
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
                      <label htmlFor="f-required-sponsorship-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Required Sponsorship Amount *
                      </label>
                      <Input id="f-required-sponsorship-amount"
                        type="number"
                        required
                        min="0"
                        step="any"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="5000000"
        className="font-bold"
                      />
                    </div>

                    <div>
                      <label htmlFor="f-currency" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Currency *
                      </label>
                      <NativeSelect id="f-currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
        className="w-full font-bold"
                      >
                        {CURRENCIES.map((cur) => (
                          <option key={cur} value={cur}>
                            {cur}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="f-deposit-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Deposit Amount (Optional)
                    </label>
                    <Input id="f-deposit-amount"
                      type="number"
                      min="0"
                      step="any"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="2500000"
                    />
                  </div>

                  <div>
                    <label htmlFor="f-payment-terms-instructions" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Payment Terms & Instructions
                    </label>
                    <Textarea id="f-payment-terms-instructions"
                      rows={3}
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      placeholder="e.g. 50% deposit payable upon contract signing; remaining 50% due 30 days prior to expo opening."
        className="resize-none"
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
                      <Input
                        type="text"
                        placeholder="Privilege title (e.g. Keynote speaking slot)"
                        value={newBenefitTitle}
                        onChange={(e) => setNewBenefitTitle(e.target.value)}
                      />
                      <Input
                        type="text"
                        placeholder="Brief detail or deliverable specification..."
                        value={newBenefitDesc}
                        onChange={(e) => setNewBenefitDesc(e.target.value)}
                      />
                    </div>
                    <Button size="sm"
                      type="button"
                      onClick={handleAddBenefit}
                    >
                      <Plus />
                      Add to Package
                    </Button>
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
                              {b.description && <div className="text-xs text-slate-500">{b.description}</div>}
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
                      <label htmlFor="f-publication-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Publication Status *
                      </label>
                      <NativeSelect id="f-publication-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as any)}
        className="w-full"
                      >
                        <option value="PUBLISHED">PUBLISHED (Visible to Public)</option>
                        <option value="DRAFT">DRAFT (Internal only)</option>
                        <option value="UNPUBLISHED">UNPUBLISHED (Temporarily hidden)</option>
                        <option value="ARCHIVED">ARCHIVED (Closed)</option>
                      </NativeSelect>
                    </div>

                    <div>
                      <label htmlFor="f-display-order" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Display Order
                      </label>
                      <Input id="f-display-order"
                        type="number"
                        min="1"
                        value={displayOrder}
                        onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 1)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="f-opening-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Opening Date
                      </label>
                      <Input id="f-opening-date"
                        type="date"
                        value={openingDate}
                        onChange={(e) => setOpeningDate(e.target.value)}
                      />
                    </div>

                    <div>
                      <label htmlFor="f-closing-date" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Closing Date
                      </label>
                      <Input id="f-closing-date"
                        type="date"
                        value={closingDate}
                        onChange={(e) => setClosingDate(e.target.value)}
                      />
                    </div>

                    <div>
                      <label htmlFor="f-max-capacity" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Max Capacity (Limit)
                      </label>
                      <Input id="f-max-capacity"
                        type="number"
                        min="1"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        placeholder="e.g. 5 sponsors max"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer Actions */}
              <DialogActions>
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={isCreating || isUpdating}>
                  {editingLevel ? "Update Sponsorship Level" : "Create Sponsorship Level"}
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}
    </div>
  );
}
