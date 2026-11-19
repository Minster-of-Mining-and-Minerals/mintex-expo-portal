"use client";

import React, { useState } from "react";
import { Link } from "@/i18n/navigation";
import {
  useGetRegistrationFormsQuery,
  useCreateRegistrationFormMutation,
  useDuplicateRegistrationFormMutation,
  useUpdateRegistrationFormStatusMutation,
  useArchiveRegistrationFormMutation,
} from "@/redux/api/registrationApi";
import { RegistrationForm } from "@/redux/types/registration";
import { DynamicFormRenderer } from "@/components/registration/DynamicFormRenderer";
import {
  Plus,
  Search,
  FileText,
  Copy,
  Archive,
  Eye,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

export default function RegistrationFormsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");

  // Create form modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newCategory, setNewCategory] = useState("Exhibition");
  const [newDescription, setNewDescription] = useState("");

  // Preview modal state
  const [previewForm, setPreviewForm] = useState<RegistrationForm | null>(null);

  const {
    data: formsData,
    isLoading,
  } = useGetRegistrationFormsQuery({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    category: categoryFilter || undefined,
    limit: 50,
  });

  const [createForm, { isLoading: isCreating }] = useCreateRegistrationFormMutation();
  const [duplicateForm] = useDuplicateRegistrationFormMutation();
  const [updateStatus] = useUpdateRegistrationFormStatusMutation();
  const [archiveForm] = useArchiveRegistrationFormMutation();

  const forms = formsData?.data || [];

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("Form title is required.");
      return;
    }

    try {
      await createForm({
        title: newTitle.trim(),
        slug: newSlug.trim() || undefined,
        category: newCategory,
        description: newDescription.trim() || undefined,
        status: "DRAFT",
        schema_definition: {
          sections: [
            {
              id: "sec_general",
              title: "General Information",
              description: "Please provide the requested details.",
              fields: [
                {
                  key: "full_name",
                  label: "Full Name",
                  type: "full_name",
                  required: true,
                  width: "1/2",
                },
                {
                  key: "email",
                  label: "Email Address",
                  type: "email",
                  required: true,
                  width: "1/2",
                },
              ],
            },
          ],
        },
      }).unwrap();

      toast.success("Registration form created successfully!");
      setIsCreateModalOpen(false);
      setNewTitle("");
      setNewSlug("");
      setNewDescription("");
    } catch (err: unknown) {
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to create form";
      toast.error(errorMsg);
    }
  };

  const handleDuplicate = async (id: string, title: string) => {
    try {
      await duplicateForm(id).unwrap();
      toast.success(`Duplicated "${title}" successfully!`);
    } catch (err: unknown) {
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to duplicate form";
      toast.error(errorMsg);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: "DRAFT" | "ACTIVE" | "ARCHIVED") => {
    try {
      await updateStatus({ id, status: nextStatus }).unwrap();
      toast.success(`Form status updated to ${nextStatus}`);
    } catch (err: unknown) {
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update status";
      toast.error(errorMsg);
    }
  };

  const handleArchive = async (id: string) => {
    if (!confirm("Are you sure you want to archive this form?")) return;
    try {
      await archiveForm(id).unwrap();
      toast.success("Form archived successfully");
    } catch (err: unknown) {
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to archive form";
      toast.error(errorMsg);
    }
  };

  // Stats calculation
  const totalCount = formsData?.pagination?.total || forms.length;
  const activeCount = forms.filter((f) => f.status === "ACTIVE").length;
  const draftCount = forms.filter((f) => f.status === "DRAFT").length;
  const totalFieldsConfigured = forms.reduce((acc, f) => acc + (f.field_count || 0), 0);

  return (
    <div className="space-y-8 p-6 md:p-8 max-w-[1400px] mx-auto text-white">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#F0D77A] uppercase tracking-wider bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-3 py-1 rounded-full mb-1">
            <Layers className="w-3.5 h-3.5" />
            Dynamic Form Builder
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Registration Forms
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Design reusable registration forms with custom fields, validation rules, and conditional logic.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-sm font-semibold shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Form
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-bold">Total Forms</div>
            <div className="text-2xl font-extrabold text-white mt-1">{totalCount}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[rgba(212,175,55,0.15)] border border-[rgba(212,175,55,0.3)] text-[#F0D77A] flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-bold">Active & Ready</div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-1">{activeCount}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-bold">Draft In-Progress</div>
            <div className="text-2xl font-extrabold text-amber-400 mt-1">{draftCount}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-bold">Configured Fields</div>
            <div className="text-2xl font-extrabold text-[#F0D77A] mt-1">{totalFieldsConfigured}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[rgba(212,175,55,0.15)] border border-[rgba(212,175,55,0.3)] text-[#F0D77A] flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#0D1829] p-4 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search forms by title, slug, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white placeholder:text-[#9CA3AF] text-sm focus:border-[#D4AF37] outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] text-sm bg-[#07101E] text-white outline-none focus:border-[#D4AF37] cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] text-sm bg-[#07101E] text-white outline-none focus:border-[#D4AF37] cursor-pointer"
          >
            <option value="">All Categories</option>
            <option value="Exhibition">Exhibition</option>
            <option value="Attendance">Attendance</option>
            <option value="Sponsorship">Sponsorship</option>
            <option value="General">General</option>
          </select>
        </div>
      </div>

      {/* Forms Table */}
      <div className="bg-[#0D1829] rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin mb-3" />
            <div className="text-sm text-[#D1D5DB] font-medium">Loading registration forms...</div>
          </div>
        ) : forms.length === 0 ? (
          <div className="p-16 text-center">
            <FileText className="w-12 h-12 text-[#9CA3AF] mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No registration forms found</h3>
            <p className="text-xs text-[#9CA3AF] mt-1 max-w-sm mx-auto">
              Create your first dynamic form to start collecting registrations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[rgba(212,175,55,0.35)] bg-gradient-to-r from-[#D4AF37]/25 via-[#C5A028]/30 to-[#D4AF37]/25 text-[#F0D77A] text-[11px] uppercase tracking-wider font-bold">
                  <th className="py-4 px-6">Form Title & Slug</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Version</th>
                  <th className="py-4 px-6">Fields</th>
                  <th className="py-4 px-6">Assigned Cards</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(212,175,55,0.1)] text-sm">
                {forms.map((form) => (
                  <tr key={form.id} className="hover:bg-[rgba(212,175,55,0.12)] transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-white hover:text-[#F0D77A] transition">
                        <Link href={`/registrations/forms/${form.id}/builder`}>
                          {form.title}
                        </Link>
                      </div>
                      <div className="text-xs text-[#9CA3AF] font-mono mt-0.5">
                        /{form.slug}
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[rgba(212,175,55,0.15)] text-[#F0D77A] border border-[rgba(212,175,55,0.3)]">
                        {form.category}
                      </span>
                    </td>

                    <td className="py-4 px-6 font-mono text-xs">
                      <span className="bg-blue-900/40 text-blue-300 font-bold px-2 py-0.5 rounded-full border border-blue-500/30">
                        v{form.currentVersion?.version_number || 1}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span className="font-semibold text-white">{form.field_count || 0}</span>
                      <span className="text-xs text-[#9CA3AF] ml-1">fields</span>
                    </td>

                    <td className="py-4 px-6">
                      <span className="font-semibold text-white">{form.card_count || 0}</span>
                      <span className="text-xs text-[#9CA3AF] ml-1">cards</span>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          form.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : form.status === "DRAFT"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : "bg-gray-500/20 text-gray-300 border border-gray-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            form.status === "ACTIVE"
                              ? "bg-emerald-400"
                              : form.status === "DRAFT"
                              ? "bg-amber-400"
                              : "bg-gray-400"
                          }`}
                        />
                        {form.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Open Designer */}
                        <Link
                          href={`/registrations/forms/${form.id}/builder`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-xs font-semibold shadow-md transition"
                          title="Open Form Designer"
                        >
                          Designer
                        </Link>

                        {/* Live Preview Button */}
                        <button
                          type="button"
                          onClick={() => setPreviewForm(form)}
                          className="p-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-[#F0D77A] hover:bg-[#D4AF37] hover:text-white transition"
                          title="Preview Form"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Duplicate */}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(form.id, form.title)}
                          className="p-1.5 rounded-lg border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-[#F0D77A] hover:bg-[#D4AF37] hover:text-white transition"
                          title="Duplicate Form"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Archive */}
                        {form.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(form.id)}
                            className="p-1.5 rounded-lg border border-red-500/30 bg-[#07101E] text-red-400 hover:bg-red-600 hover:text-white transition"
                            title="Archive Form"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        )}

                        {/* Status Toggle / Archive */}
                        {form.status !== "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(form.id, "ACTIVE")}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 text-xs font-semibold transition"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(form.id, "DRAFT")}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs font-semibold transition"
                          >
                            Set Draft
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Create New Form */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.35)] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative text-white">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-5 right-5 text-[#9CA3AF] hover:text-white p-1 rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-white tracking-tight mb-1">
              Create Registration Form
            </h3>
            <p className="text-xs text-[#9CA3AF] mb-6">
              Create a reusable form template. You can configure sections, validation, and conditions in the designer.
            </p>

            <form onSubmit={handleCreateForm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#D1D5DB] uppercase tracking-wider mb-1">
                  Form Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Exhibitor Registration 2025"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white placeholder:text-[#9CA3AF] text-sm focus:border-[#D4AF37] outline-none transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#D1D5DB] uppercase tracking-wider mb-1">
                  Slug / Unique Identifier
                </label>
                <input
                  type="text"
                  placeholder="e.g. exhibitor-registration-2025 (auto-generated if empty)"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white placeholder:text-[#9CA3AF] text-sm focus:border-[#D4AF37] outline-none transition font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#D1D5DB] uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] text-sm bg-[#07101E] text-white outline-none focus:border-[#D4AF37] cursor-pointer"
                >
                  <option value="Exhibition" className="bg-[#0D1829] text-white">Exhibition</option>
                  <option value="Attendance" className="bg-[#0D1829] text-white">Attendance / Visitor</option>
                  <option value="Sponsorship" className="bg-[#0D1829] text-white">Sponsorship</option>
                  <option value="Investor" className="bg-[#0D1829] text-white">Investor</option>
                  <option value="Media" className="bg-[#0D1829] text-white">Media</option>
                  <option value="General" className="bg-[#0D1829] text-white">General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#D1D5DB] uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the purpose of this form..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white placeholder:text-[#9CA3AF] text-sm focus:border-[#D4AF37] outline-none transition"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[rgba(212,175,55,0.35)] bg-[#07101E] text-[#D1D5DB] hover:text-white hover:bg-white/10 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-sm font-semibold shadow-md transition disabled:opacity-50"
                >
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create & Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Live Preview */}
      {previewForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.35)] rounded-3xl max-w-4xl w-full p-6 md:p-10 shadow-2xl relative my-8 text-white">
            <button
              type="button"
              onClick={() => setPreviewForm(null)}
              className="absolute top-6 right-6 text-[#9CA3AF] hover:text-white p-1.5 rounded-full border border-[rgba(212,175,55,0.3)] hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6 pb-4 border-b border-[rgba(212,175,55,0.2)] flex items-center gap-3">
              <span className="bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F0D77A] font-bold text-xs uppercase px-3 py-1 rounded-full">
                Interactive Live Preview (v{previewForm.currentVersion?.version_number || 1})
              </span>
              <span className="text-xs text-[#9CA3AF]">
                (Fields and conditional logic operate in client-test mode)
              </span>
            </div>

            <div className="max-h-[75vh] overflow-y-auto pr-2">
              <DynamicFormRenderer
                schema={previewForm.currentVersion?.schema_definition || { sections: [] }}
                cardTitle={previewForm.title}
                previewMode={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

