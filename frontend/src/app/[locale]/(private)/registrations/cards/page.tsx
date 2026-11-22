"use client";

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
  Loader2,
  X,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-toastify";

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
    if (!confirm("Are you sure you want to delete/archive this registration card?")) return;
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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-amber-50 border border-amber-200 px-3 py-1 rounded-full mb-1">
            <ListChecks className="w-3.5 h-3.5" />
            Public Registration Portals
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Registration Cards
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure registration categories, assign dynamic forms, and control what is published on the public About page.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold transition cursor-pointer bg-primary hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Create Registration Card
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Cards</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{cards.length}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-border text-primary flex items-center justify-center">
            <ListChecks className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Published Live</div>
            <div className="text-2xl font-bold text-green-800 mt-1">
              {cards.filter((c) => c.status === "PUBLISHED").length}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-green-100 border border-green-200 text-green-800 flex items-center justify-center">
            <Eye className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Unpublished / Draft</div>
            <div className="text-2xl font-bold text-amber-900 mt-1">
              {cards.filter((c) => c.status !== "PUBLISHED").length}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-100 border border-amber-200 text-amber-900 flex items-center justify-center">
            <EyeOff className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Submissions Logged</div>
            <div className="text-2xl font-bold text-primary mt-1">
              {cards.reduce((acc, c) => acc + (c.submission_count || 0), 0)}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-border text-primary flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-card p-4 rounded-xl border border-border flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search cards..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none transition"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-border text-sm bg-card text-slate-900 outline-none focus:border-ring cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="UNPUBLISHED">Unpublished</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      </div>

      {/* Cards Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
            <div className="text-sm text-slate-600 font-medium">Loading registration cards...</div>
          </div>
        ) : cards.length === 0 ? (
          <div className="p-16 text-center">
            <ListChecks className="w-12 h-12 text-slate-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No registration cards found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Create and publish a card to make it visible on the public About page.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-sidebar text-white text-[13px] font-semibold">
                  <th className="py-4 px-4 w-12 text-center">Order</th>
                  <th className="py-4 px-6">Card Title & Icon</th>
                  <th className="py-4 px-6">Assigned Form</th>
                  <th className="py-4 px-6">Badge / Tag</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Submissions</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {cards.map((card, idx) => (
                  <tr key={card.id} className="bg-card even:bg-slate-50 hover:bg-slate-100 transition-colors">
                    {/* Reorder Buttons */}
                    <td className="py-4 px-4 text-center">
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
                    </td>

                    {/* Card Title & Icon */}
                    <td className="py-4 px-6">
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
                    </td>

                    {/* Assigned Form */}
                    <td className="py-4 px-6">
                      {card.form ? (
                        <div>
                          <div className="font-semibold text-slate-900">
                            {card.form.title}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[11px] bg-blue-900/40 text-sky-800 border border-sky-200 px-1.5 py-0.2 rounded font-bold">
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
                    </td>

                    {/* Badge */}
                    <td className="py-4 px-6">
                      {card.badge_text ? (
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-primary border border-border">
                          {card.badge_text}
                        </span>
                      ) : (
                        <span className="text-slate-500 text-xs">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6">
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
                    </td>

                    {/* Submission count */}
                    <td className="py-4 px-6">
                      <span className="font-bold text-slate-900">
                        {card.submission_count || 0}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">records</span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Create / Edit Card */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-xl max-w-xl w-full p-6 md:p-8 relative my-8 text-slate-900">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-slate-500 hover:text-slate-900 p-1 rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-slate-900 tracking-tight mb-1">
              {editingCard ? "Edit Registration Card" : "Create Registration Card"}
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Configure how this registration category appears on the public portal and link it to an active form.
            </p>

            <form onSubmit={handleSaveCard} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Card Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Exhibitor Registration"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Slug (URL Key)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. exhibitor"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm font-mono focus:border-ring outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Badge Text (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Prime Spaces, Early Bird"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                  />
                </div>
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  Icon
                </label>
                <div className="grid grid-cols-6 gap-2">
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
                      >
                        <DynamicIcon name={icName} className="w-5 h-5" />
                        <span className="text-[9px] truncate max-w-full font-mono">{icName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Assignment Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Assigned Registration Form *
                </label>
                <select
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-sm bg-card text-slate-900 outline-none focus:border-ring cursor-pointer"
                  required
                >
                  <option value="">Select a configured form...</option>
                  {forms.map((f) => (
                    <option key={f.id} value={f.id} className="bg-card text-slate-900">
                      {f.title} (v{f.currentVersion?.version_number || 1}) - {f.status} [{f.category}]
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Only forms in ACTIVE status can be published for public submissions.
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Short Description (Shown on cards)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Showcase your minerals and equipment..."
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Opening Date
                  </label>
                  <input
                    type="date"
                    value={openingDate}
                    onChange={(e) => setOpeningDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-border bg-card text-slate-900 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Closing Date
                  </label>
                  <input
                    type="date"
                    value={closingDate}
                    onChange={(e) => setClosingDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-border bg-card text-slate-900 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Capacity Limit (Optional)
                  </label>
                  <input
                    type="number"
                    placeholder="Unlimited"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-border bg-card text-slate-900 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Publication Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED")}
                    className="w-full px-4 py-2 rounded-xl border border-border text-xs bg-card text-slate-900 outline-none cursor-pointer"
                  >
                    <option value="DRAFT" className="bg-card text-slate-900">DRAFT (Admin only)</option>
                    <option value="PUBLISHED" className="bg-card text-slate-900">PUBLISHED (Live on About page)</option>
                    <option value="UNPUBLISHED" className="bg-card text-slate-900">UNPUBLISHED (Hidden)</option>
                    <option value="ARCHIVED" className="bg-card text-slate-900">ARCHIVED (Historical)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-border bg-card text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-semibold transition disabled:opacity-50 bg-primary hover:bg-primary/90"
                >
                  {isCreating || isUpdating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
