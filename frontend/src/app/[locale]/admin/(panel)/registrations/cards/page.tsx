"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, RowsSkeleton } from "@/components/common/StateViews";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { confirmDialog } from "@/components/common/confirm-dialog";
import React, { useState } from "react";
import {
  useGetRegistrationCardsQuery,
  useGetRegistrationFormsQuery,
  useCreateRegistrationCardMutation,
  useUpdateRegistrationCardMutation,
  useUpdateRegistrationCardStatusMutation,
  useDeleteRegistrationCardMutation,
  useReorderRegistrationCardsMutation,
} from "@/redux/api/registrationApi";
import { RegistrationCard } from "@/redux/types/registration";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import {
  Plus,
  Search,
  ListChecks,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Edit,
  Trash2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

const AVAILABLE_ICONS = [
  "Building2",
  "UsersRound",
  "Award",
  "Gem",
  "ClipboardList",
  "Briefcase",
  "FileText",
  "Globe",
  "Star",
  "ShieldCheck",
  "Calendar",
  "Layers",
];

export default function RegistrationCardsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<RegistrationCard | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [detailedDesc, setDetailedDesc] = useState("");
  const [icon, setIcon] = useState("ClipboardList");
  const [badgeText, setBadgeText] = useState("");
  const [formId, setFormId] = useState("");
  const [openingDate, setOpeningDate] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [capacity, setCapacity] = useState<string>("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED">("DRAFT");

  const { data: cardsData, isLoading, refetch } = useGetRegistrationCardsQuery({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
  });

  const { data: formsData } = useGetRegistrationFormsQuery({ limit: 100 });

  const [createCard, { isLoading: isCreating }] = useCreateRegistrationCardMutation();
  const [updateCard, { isLoading: isUpdating }] = useUpdateRegistrationCardMutation();
  const [updateStatus] = useUpdateRegistrationCardStatusMutation();
  const [deleteCard] = useDeleteRegistrationCardMutation();
  const [reorderCards] = useReorderRegistrationCardsMutation();

  const cards = cardsData?.data || [];
  const forms = formsData?.data || [];

  const handleOpenCreateModal = () => {
    setEditingCard(null);
    setTitle("");
    setSlug("");
    setShortDesc("");
    setDetailedDesc("");
    setIcon("ClipboardList");
    setBadgeText("");
    setFormId(forms.find((f) => f.status === "ACTIVE")?.id || "");
    setOpeningDate("");
    setClosingDate("");
    setCapacity("");
    setStatus("DRAFT");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (card: RegistrationCard) => {
    setEditingCard(card);
    setTitle(card.title);
    setSlug(card.slug);
    setShortDesc(card.short_description || "");
    setDetailedDesc(card.detailed_description || "");
    setIcon(card.icon || "ClipboardList");
    setBadgeText(card.badge_text || "");
    setFormId(card.form_id || "");
    setOpeningDate(card.opening_date ? card.opening_date.split("T")[0] : "");
    setClosingDate(card.closing_date ? card.closing_date.split("T")[0] : "");
    setCapacity(card.capacity ? String(card.capacity) : "");
    setStatus(card.status);
    setIsModalOpen(true);
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Card title is required");
      return;
    }

    if (status === "PUBLISHED") {
      if (!formId) {
        toast.error("You must assign an active registration form before publishing this card.");
        return;
      }
      const selectedForm = forms.find((f) => f.id === formId);
      if (selectedForm && selectedForm.status !== "ACTIVE") {
        toast.error("Cannot publish: The assigned form is not ACTIVE. Please activate the form first.");
        return;
      }
    }

    const payload: Partial<RegistrationCard> = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      short_description: shortDesc.trim() || undefined,
      detailed_description: detailedDesc.trim() || undefined,
      icon,
      badge_text: badgeText.trim() || undefined,
      form_id: formId || undefined,
      opening_date: openingDate || undefined,
      closing_date: closingDate || undefined,
      capacity: capacity ? parseInt(capacity, 10) : undefined,
      status,
    };

    try {
      if (editingCard) {
        await updateCard({ id: editingCard.id, data: payload }).unwrap();
        toast.success("Registration card updated successfully!");
      } else {
        await createCard(payload).unwrap();
        toast.success("Registration card created successfully!");
      }
      setIsModalOpen(false);
      refetch();
    } catch (err: unknown) {
      console.error("Save card error:", err);
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || errorObj?.message || "Failed to save card");
    }
  };

  const handleTogglePublish = async (card: RegistrationCard) => {
    const nextStatus = card.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED";
    try {
      await updateStatus({ id: card.id, status: nextStatus }).unwrap();
      toast.success(
        nextStatus === "PUBLISHED"
          ? "Card published! Now visible on public About page."
          : "Card unpublished! Hidden from public portal."
      );
      refetch();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || errorObj?.message || "Status update failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!(await confirmDialog({ title: "Delete or archive this registration card?", description: "A card that already has submissions is archived instead of deleted.", confirmLabel: "Delete or archive", destructive: true }))) return;
    try {
      const res = await deleteCard(id).unwrap();
      toast.success(res.message || "Card deleted successfully");
      refetch();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || "Failed to delete card");
    }
  };

  const handleMoveOrder = async (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= cards.length) return;

    const currentCard = cards[index];
    const targetCard = cards[targetIdx];

    try {
      await reorderCards([
        { id: currentCard.id, display_order: targetIdx + 1 },
        { id: targetCard.id, display_order: index + 1 },
      ]).unwrap();
      refetch();
    } catch {
      toast.error("Failed to reorder cards");
    }
  };

  return (
    <div className="w-full space-y-4 text-slate-900">
      <PageHeader
        title="Registration Cards"
        description="Configure registration categories, assign dynamic forms, and control what is published on the public About page."
        actions={
          <Button onClick={handleOpenCreateModal}>
            <Plus />
            Create Registration Card
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiTile label="Total Cards" value={cards.length} icon={ListChecks} />

        <KpiTile label="Published Live" value={cards.filter((c) => c.status === "PUBLISHED").length} icon={Eye} tone="success" />

        <KpiTile label="Unpublished / Draft" value={cards.filter((c) => c.status !== "PUBLISHED").length} icon={EyeOff} tone="warning" />

        <KpiTile label="Submissions Logged" value={cards.reduce((acc, c) => acc + (c.submission_count || 0), 0)} icon={Sparkles} />
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-card p-4 rounded-xl border border-border flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input aria-label="Search cards"
            type="text"
            placeholder="Search cards..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
        className="pl-9"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <NativeSelect aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="UNPUBLISHED">Unpublished</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </NativeSelect>
        </div>
      </div>

      {/* Cards Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <RowsSkeleton />
        ) : cards.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No registration cards found"
            description="Create and publish a card to make it visible on the public About page."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">Order</TableHead>
                  <TableHead>Card Title & Icon</TableHead>
                  <TableHead>Assigned Form</TableHead>
                  <TableHead>Badge / Tag</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submissions</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cards.map((card, idx) => (
                  <TableRow key={card.id}>
                    {/* Reorder Buttons */}
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, "up")}
                          disabled={idx === 0}
                          className="text-slate-500 hover:text-slate-900 disabled:opacity-20"
                          title="Move Up"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono text-xs text-primary font-bold">
                          {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, "down")}
                          disabled={idx === cards.length - 1}
                          className="text-slate-500 hover:text-slate-900 disabled:opacity-20"
                          title="Move Down"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </TableCell>

                    {/* Card Title & Icon */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-border text-primary flex items-center justify-center shrink-0">
                          <DynamicIcon name={card.icon} className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 leading-snug">
                            {card.title}
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            /{card.slug}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Assigned Form */}
                    <TableCell>
                      {card.form ? (
                        <div>
                          <div className="font-semibold text-slate-900">
                            {card.form.title}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs bg-blue-900/40 text-sky-800 border border-sky-200 px-1.5 py-0.2 rounded font-bold">
                              v{card.assignedVersion?.version_number || card.form.currentVersion?.version_number || 1}
                            </span>
                            <span>• {card.form.category}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-200 px-2 py-1 rounded">
                          No Form Assigned
                        </span>
                      )}
                    </TableCell>

                    {/* Badge */}
                    <TableCell>
                      {card.badge_text ? (
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-primary border border-border">
                          {card.badge_text}
                        </span>
                      ) : (
                        <span className="text-slate-500 text-xs">—</span>
                      )}
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          card.status === "PUBLISHED"
                            ? "bg-green-100 text-green-800 border border-green-200"
                            : card.status === "UNPUBLISHED"
                            ? "bg-slate-500/20 text-slate-600 border border-slate-500/30"
                            : "bg-amber-100 text-amber-900 border border-amber-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            card.status === "PUBLISHED"
                              ? "bg-emerald-400"
                              : card.status === "UNPUBLISHED"
                              ? "bg-slate-400"
                              : "bg-amber-400"
                          }`}
                        />
                        {card.status}
                      </span>
                    </TableCell>

                    {/* Submission count */}
                    <TableCell>
                      <span className="font-bold text-slate-900">
                        {card.submission_count || 0}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">records</span>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Publish / Unpublish Toggle */}
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(card)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            card.status === "PUBLISHED"
                              ? "bg-card border border-border text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                          }`}
                        >
                          {card.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(card)}
                          className="p-1.5 rounded-lg border border-border bg-card text-primary hover:bg-primary hover:text-white transition"
                          title="Edit Card"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* View Public Registration Link */}
                        <a
                          href={`/register?card=${card.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg border border-border bg-card text-primary hover:bg-primary hover:text-white transition"
                          title="Open Public Registration Page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDelete(card.id)}
                          className="p-1.5 rounded-lg border border-red-200 bg-card text-red-700 hover:bg-red-600 hover:text-white transition"
                          title="Delete Card"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Modal: Create / Edit Card */}
      {isModalOpen && (
        <AdminDialog
          size="lg"
          title={editingCard ? "Edit Registration Card" : "Create Registration Card"}
          description="Configure how this registration category appears on the public portal and link it to an active form."
          onClose={() => setIsModalOpen(false)}
        >
            <form onSubmit={handleSaveCard} className="space-y-4">
              <div>
                <label htmlFor="f-card-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Card Title *
                </label>
                <Input id="f-card-title"
                  type="text"
                  placeholder="e.g. Exhibitor Registration"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-slug" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Slug (URL Key)
                  </label>
                  <Input id="f-slug"
                    type="text"
                    placeholder="e.g. exhibitor"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
        className="font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="f-badge-text" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Badge Text (Optional)
                  </label>
                  <Input id="f-badge-text"
                    type="text"
                    placeholder="e.g. Prime Spaces, Early Bird"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                  />
                </div>
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {AVAILABLE_ICONS.map((icName) => {
                    const isSelected = icon === icName;
                    return (
                      <button
                        key={icName}
                        type="button"
                        onClick={() => setIcon(icName)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                          isSelected
                            ? "border-ring bg-slate-100 text-primary shadow-sm"
                            : "border-border bg-card hover:bg-slate-50 text-slate-600"
                        }`}
                        title={icName}
                        aria-pressed={isSelected}
                      >
                        <DynamicIcon name={icName} className="w-5 h-5" />
                        <span className="w-full truncate text-center text-xs">{icName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Assignment Selector */}
              <div>
                <label htmlFor="f-assigned-registration-form" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Assigned Registration Form *
                </label>
                <NativeSelect id="f-assigned-registration-form"
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
        className="w-full"
                  required
                >
                  <option value="">Select a configured form...</option>
                  {forms.map((f) => (
                    <option key={f.id} value={f.id} className="bg-card text-slate-900">
                      {f.title} (v{f.currentVersion?.version_number || 1}) - {f.status} [{f.category}]
                    </option>
                  ))}
                </NativeSelect>
                <span className="text-xs text-slate-500 mt-0.5 block">
                  Only forms in ACTIVE status can be published for public submissions.
                </span>
              </div>

              <div>
                <label htmlFor="f-short-description" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Short Description (Shown on cards)
                </label>
                <Input id="f-short-description"
                  type="text"
                  placeholder="e.g. Showcase your minerals and equipment..."
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="f-capacity-limit" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Capacity Limit (Optional)
                  </label>
                  <Input id="f-capacity-limit"
                    type="number"
                    placeholder="Unlimited"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="f-publication-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Publication Status
                  </label>
                  <NativeSelect id="f-publication-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED")}
        className="w-full"
                  >
                    <option value="DRAFT" className="bg-card text-slate-900">DRAFT (Admin only)</option>
                    <option value="PUBLISHED" className="bg-card text-slate-900">PUBLISHED (Live on About page)</option>
                    <option value="UNPUBLISHED" className="bg-card text-slate-900">UNPUBLISHED (Hidden)</option>
                    <option value="ARCHIVED" className="bg-card text-slate-900">ARCHIVED (Historical)</option>
                  </NativeSelect>
                </div>
              </div>

              <DialogActions>
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={isCreating || isUpdating}>
                  Save Card
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}
    </div>
  );
}
