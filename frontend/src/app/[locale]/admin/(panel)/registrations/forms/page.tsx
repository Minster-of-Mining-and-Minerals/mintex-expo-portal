"use client";

import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, RowsSkeleton } from "@/components/common/StateViews";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { confirmDialog } from "@/components/common/confirm-dialog";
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
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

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
    if (!(await confirmDialog({ title: "Archive this form?", description: "It moves to the Archived status.", confirmLabel: "Archive form", destructive: true }))) return;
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
    <div className="w-full space-y-4 text-slate-900">
      <PageHeader
        title="Registration Forms"
        description="Design reusable registration forms with custom fields, validation rules, and conditional logic."
        actions={
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus />
            Create New Form
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiTile label="Total Forms" value={totalCount} icon={FileText} />

        <KpiTile label="Active & Ready" value={activeCount} icon={CheckCircle2} tone="success" />

        <KpiTile label="Draft In-Progress" value={draftCount} icon={Clock} tone="warning" />

        <KpiTile label="Configured Fields" value={totalFieldsConfigured} icon={Sparkles} />
      </div>

      {/* Filters & Search */}
      <div className="bg-card p-4 rounded-xl border border-border flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input aria-label="Search forms by title, slug, description"
            type="text"
            placeholder="Search forms by title, slug, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
        className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <NativeSelect aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </NativeSelect>

          <NativeSelect aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="Exhibition">Exhibition</option>
            <option value="Attendance">Attendance</option>
            <option value="Sponsorship">Sponsorship</option>
            <option value="General">General</option>
          </NativeSelect>
        </div>
      </div>

      {/* Forms Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <RowsSkeleton />
        ) : forms.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No registration forms found"
            description="Create your first dynamic form to start collecting registrations."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Form Title & Slug</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Fields</TableHead>
                  <TableHead>Assigned Cards</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {forms.map((form) => (
                  <TableRow key={form.id}>
                    <TableCell>
                      <div className="font-bold text-slate-900 hover:text-primary transition">
                        <Link href={`/admin/registrations/forms/${form.id}/builder`}>
                          {form.title}
                        </Link>
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        /{form.slug}
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-primary border border-border">
                        {form.category}
                      </span>
                    </TableCell>

                    <TableCell className="font-mono text-xs">
                      <span className="bg-blue-900/40 text-sky-800 font-bold px-2 py-0.5 rounded-full border border-sky-200">
                        v{form.currentVersion?.version_number || 1}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="font-semibold text-slate-900">{form.field_count || 0}</span>
                      <span className="text-xs text-slate-500 ml-1">fields</span>
                    </TableCell>

                    <TableCell>
                      <span className="font-semibold text-slate-900">{form.card_count || 0}</span>
                      <span className="text-xs text-slate-500 ml-1">cards</span>
                    </TableCell>

                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${
                          form.status === "ACTIVE"
                            ? "bg-green-100 text-green-800 border border-green-200"
                            : form.status === "DRAFT"
                            ? "bg-amber-100 text-amber-900 border border-amber-200"
                            : "bg-slate-500/20 text-slate-600 border border-slate-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            form.status === "ACTIVE"
                              ? "bg-emerald-400"
                              : form.status === "DRAFT"
                              ? "bg-amber-400"
                              : "bg-slate-400"
                          }`}
                        />
                        {form.status}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Open Designer */}
                        <Link
                          href={`/admin/registrations/forms/${form.id}/builder`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition bg-primary hover:bg-primary/90"
                          title="Open Form Designer"
                        >
                          Designer
                        </Link>

                        {/* Live Preview Button */}
                        <button
                          type="button"
                          onClick={() => setPreviewForm(form)}
                          className="p-1.5 rounded-lg border border-border bg-card text-primary hover:bg-primary hover:text-white transition"
                          title="Preview Form"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Duplicate */}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(form.id, form.title)}
                          className="p-1.5 rounded-lg border border-border bg-card text-primary hover:bg-primary hover:text-white transition"
                          title="Duplicate Form"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Archive */}
                        {form.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(form.id)}
                            className="p-1.5 rounded-lg border border-red-200 bg-card text-red-700 hover:bg-red-600 hover:text-white transition"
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
                            className="px-2.5 py-1.5 rounded-lg border border-green-200 bg-green-100 text-green-800 hover:bg-green-100 text-xs font-semibold transition"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(form.id, "DRAFT")}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-100 text-xs font-semibold transition"
                          >
                            Set Draft
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Modal: Create New Form */}
      {isCreateModalOpen && (
        <AdminDialog
          title="Create Registration Form"
          description="Create a reusable form template. You can configure sections, validation, and conditions in the designer."
          onClose={() => setIsCreateModalOpen(false)}
        >
            <form onSubmit={handleCreateForm} className="space-y-4">
              <div>
                <label htmlFor="f-form-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Form Title *
                </label>
                <Input id="f-form-title"
                  type="text"
                  placeholder="e.g. Exhibitor Registration 2025"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="f-slug-unique-identifier" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Slug / Unique Identifier
                </label>
                <Input id="f-slug-unique-identifier"
                  type="text"
                  placeholder="e.g. exhibitor-registration-2025 (auto-generated if empty)"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
        className="font-mono"
                />
              </div>

              <div>
                <label htmlFor="f-category" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Category
                </label>
                <NativeSelect id="f-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
        className="w-full"
                >
                  <option value="Exhibition" className="bg-card text-slate-900">Exhibition</option>
                  <option value="Attendance" className="bg-card text-slate-900">Attendance / Visitor</option>
                  <option value="Sponsorship" className="bg-card text-slate-900">Sponsorship</option>
                  <option value="Investor" className="bg-card text-slate-900">Investor</option>
                  <option value="Media" className="bg-card text-slate-900">Media</option>
                  <option value="General" className="bg-card text-slate-900">General</option>
                </NativeSelect>
              </div>

              <div>
                <label htmlFor="f-description" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <Textarea id="f-description"
                  rows={3}
                  placeholder="Describe the purpose of this form..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>

              <DialogActions>
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={isCreating}>
                  Create & Save
                </Button>
              </DialogActions>
            </form>
        </AdminDialog>
      )}

      {/* Modal: Live Preview */}
      {previewForm && (
        <AdminDialog
          size="xl"
          title={previewForm.title}
          status={
            <Badge variant="outline">Interactive Live Preview (v{previewForm.currentVersion?.version_number || 1})</Badge>
          }
          description="Fields and conditional logic operate in client-test mode."
          onClose={() => setPreviewForm(null)}
        >
              <DynamicFormRenderer
                schema={previewForm.currentVersion?.schema_definition || { sections: [] }}
                cardTitle={previewForm.title}
                previewMode={true}
              />
        </AdminDialog>
      )}
    </div>
  );
}

