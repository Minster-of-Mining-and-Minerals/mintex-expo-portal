"use client";

import React, { useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  useGetRegistrationSubmissionsQuery,
  useGetRegistrationSubmissionByIdQuery,
  useUpdateRegistrationSubmissionStatusMutation,
  useGetRegistrationCardsQuery,
  useGetRegistrationFormsQuery,
} from "@/redux/api/registrationApi";
import {
  RegistrationSubmission,
  RegistrationResponse,
} from "@/redux/types/registration";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilterField, ActionButton } from "@/types/tableLayout";
import { format } from "date-fns";
import {
  Download,
  Copy,
  Check,
  Eye,
  FileText,
  FileCheck,
  Loader2,
  X,
  Upload,
} from "lucide-react";
import { toast } from "react-toastify";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; badgeVariant: "default" | "secondary" | "outline" | "destructive" }
> = {
  SUBMITTED: { label: "Submitted", color: "bg-blue-50 text-blue-700 border-blue-200", badgeVariant: "secondary" },
  UNDER_REVIEW: { label: "Under Review", color: "bg-amber-50 text-amber-700 border-amber-200", badgeVariant: "outline" },
  APPROVED: { label: "Approved", color: "bg-emerald-50 text-emerald-700 border-emerald-200", badgeVariant: "default" },
  REJECTED: { label: "Rejected", color: "bg-red-50 text-red-700 border-red-200", badgeVariant: "destructive" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-600 border-gray-200", badgeVariant: "outline" },
};

type SubmissionStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export default function SubmittedRegistrationsPage() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") || "";

  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(15);
  const [cardFilter, setCardFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formFilter, setFormFilter] = useState("");

  // Detail Modal State
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [statusChange, setStatusChange] = useState<SubmissionStatus>("SUBMITTED");
  const [reviewNotes, setReviewNotes] = useState("");
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const { data: cardsData } = useGetRegistrationCardsQuery({ limit: 100 });
  const { data: formsData } = useGetRegistrationFormsQuery({ limit: 100 });

  const cards = cardsData?.data || [];
  const forms = formsData?.data || [];

  const {
    data: submissionsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetRegistrationSubmissionsQuery({
    search: searchQuery.trim() || undefined,
    status: statusFilter || undefined,
    card_id: cardFilter || undefined,
    form_id: formFilter || undefined,
    page: pageIndex + 1,
    limit: pageSize,
  });

  const { data: selectedSubmission, isLoading: isDetailLoading } =
    useGetRegistrationSubmissionByIdQuery(selectedSubmissionId!, {
      skip: !selectedSubmissionId,
    });

  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateRegistrationSubmissionStatusMutation();

  const submissions = submissionsData?.data || [];
  const totalPages = submissionsData?.pagination?.totalPages || 1;
  const totalCount = submissionsData?.pagination?.total || submissions.length;

  const handlePagination = (newPageIndex: number, newPageSize: number) => {
    setPageIndex(newPageIndex);
    setPageSize(newPageSize);
  };

  const handleOpenDetail = (sub: RegistrationSubmission) => {
    setSelectedSubmissionId(sub.id);
    setStatusChange(sub.status as SubmissionStatus);
    setReviewNotes(sub.notes || "");
  };

  const handleSaveStatus = async () => {
    if (!selectedSubmissionId) return;
    try {
      await updateStatus({
        id: selectedSubmissionId,
        status: statusChange,
        notes: reviewNotes.trim() || undefined,
      }).unwrap();
      toast.success("Submission status updated successfully");
      refetch();
    } catch (err: unknown) {
      const errorMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update status";
      toast.error(errorMsg);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRef(text);
    setTimeout(() => setCopiedRef(null), 2000);
    toast.success("Reference number copied!");
  };

  const handleExportCsv = () => {
    const backendUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:4000/api";
    const url = `${backendUrl}/admin/registrations/export?format=csv${
      cardFilter ? `&card_id=${cardFilter}` : ""
    }${statusFilter ? `&status=${statusFilter}` : ""}`;

    window.open(url, "_blank");
  };

  // Group responses by section if form schema is available
  const responseDataBySection = useMemo(() => {
    if (!selectedSubmission) return [];
    const responses = selectedSubmission.responses || [];
    const schema = selectedSubmission.formVersion?.schema_definition;

    if (!schema?.sections || schema.sections.length === 0) {
      return [{ title: "Submitted Responses", responses }];
    }

    return schema.sections
      .map((sec) => {
        const secFieldKeys = new Set(sec.fields?.map((f) => f.key) || []);
        const matchedResponses = responses.filter((r) =>
          secFieldKeys.has(r.field_key)
        );
        return {
          title: sec.title,
          description: sec.description,
          responses: matchedResponses,
        };
      })
      .filter((g) => g.responses.length > 0);
  }, [selectedSubmission]);

  // Columns definition for DataTable template
  const columns: ColumnDef<RegistrationSubmission>[] = useMemo(
    () => [
      {
        accessorKey: "reference_number",
        header: "Ref #",
        cell: ({ row }) => {
          const ref = row.original.reference_number;
          return (
            <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-gray-800">
              <span className="bg-gray-100 px-2 py-1 rounded text-[#b88f14] font-bold">
                {ref}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(ref)}
                className="text-gray-400 hover:text-gray-700 p-0.5 rounded transition"
                title="Copy Reference"
              >
                {copiedRef === ref ? (
                  <Check className="w-3.5 h-3.5 text-green-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          );
        },
      },
      {
        accessorKey: "applicant_name",
        header: "Applicant / Entity",
        cell: ({ row }) => {
          const name = row.original.applicant_name || "Anonymous";
          const company = row.original.applicant_company;
          return (
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-[#2F4858]">{name}</span>
              {company && (
                <span className="text-xs text-gray-500 font-medium">
                  {company}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "applicant_email",
        header: "Contact",
        cell: ({ row }) => {
          const email = row.original.applicant_email;
          const phone = row.original.applicant_phone;
          return (
            <div className="flex flex-col text-xs space-y-0.5 text-gray-600">
              {email ? (
                <span className="truncate max-w-[180px] font-medium">{email}</span>
              ) : (
                <span className="text-gray-400">No email</span>
              )}
              {phone && (
                <span className="text-gray-500 font-mono text-[11px]">
                  {phone}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "card",
        header: "Category (Published Card)",
        cell: ({ row }) => {
          const card = row.original.card;
          if (!card) {
            return <span className="text-xs text-gray-400">—</span>;
          }
          return (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-golden-50 border border-golden-classic/30 text-[#073954] text-xs font-semibold">
              <DynamicIcon name={card.icon} className="w-3.5 h-3.5 text-[#b88f14]" />
              <span>{card.title}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "form",
        header: "Form / Version",
        cell: ({ row }) => {
          const form = row.original.form;
          const version = row.original.version_number;
          return (
            <div className="flex items-center gap-1.5 text-xs text-gray-700">
              <span className="truncate max-w-[140px] font-medium">
                {form?.title || "Form"}
              </span>
              <span className="bg-gray-100 text-gray-500 text-[10px] px-1.5 py-0.5 rounded font-bold font-mono">
                v{version}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = row.original.status;
          const cfg = STATUS_CONFIG[status] || {
            label: status,
            color: "bg-gray-100 text-gray-700",
            badgeVariant: "outline",
          };
          return (
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${cfg.color}`}
            >
              {cfg.label}
            </span>
          );
        },
      },
      {
        accessorKey: "submitted_at",
        header: "Submission Date",
        cell: ({ row }) => {
          const d = row.original.submitted_at;
          if (!d) return <span className="text-xs text-gray-400">—</span>;
          try {
            return (
              <span className="text-xs text-gray-500 whitespace-nowrap">
                {format(new Date(d), "MMM d, yyyy · h:mm a")}
              </span>
            );
          } catch {
            return <span className="text-xs text-gray-500">{String(d)}</span>;
          }
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleOpenDetail(row.original)}
                title="View & Review Submission"
                className="hover:bg-golden-classic/10 hover:text-golden-classic text-[#2F4858]"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          );
        },
      },
    ],
    [copiedRef]
  );

  // Filters for TableLayout
  const filters: FilterField[] = useMemo(
    () => [
      {
        key: "card_id",
        label: "Category (Published Card)",
        type: "select",
        placeholder: "All Categories",
        value: cardFilter,
        onChange: (val: string) => {
          setCardFilter(val === "__all__" ? "" : val);
          setPageIndex(0);
        },
        options: [
          { label: "All Categories", value: "__all__" },
          ...cards.map((c) => ({ label: c.title, value: c.id })),
        ],
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        placeholder: "All Statuses",
        value: statusFilter,
        onChange: (val: string) => {
          setStatusFilter(val === "__all__" ? "" : val);
          setPageIndex(0);
        },
        options: [
          { label: "All Statuses", value: "__all__" },
          { label: "Submitted", value: "SUBMITTED" },
          { label: "Under Review", value: "UNDER_REVIEW" },
          { label: "Approved", value: "APPROVED" },
          { label: "Rejected", value: "REJECTED" },
          { label: "Cancelled", value: "CANCELLED" },
        ],
      },
      {
        key: "form_id",
        label: "Assigned Form",
        type: "select",
        placeholder: "All Forms",
        value: formFilter,
        onChange: (val: string) => {
          setFormFilter(val === "__all__" ? "" : val);
          setPageIndex(0);
        },
        options: [
          { label: "All Forms", value: "__all__" },
          ...forms.map((f) => ({ label: f.title, value: f.id })),
        ],
      },
    ],
    [cardFilter, statusFilter, formFilter, cards, forms]
  );

  const actions: ActionButton[] = [
    {
      label: "Export CSV",
      icon: <Download className="h-4 w-4" />,
      variant: "outline",
      onClick: handleExportCsv,
    },
  ];

  return (
    <>
      <TableLayout
        title="Submitted Registrations"
        description={
          isLoading || isFetching
            ? "Loading applicant submissions…"
            : `${totalCount} submission${totalCount === 1 ? "" : "s"} total across published categories`
        }
        actions={actions}
        filters={filters}
        filterColumnsPerRow={3}
      >
        <DataTable
          columns={columns}
          data={submissions}
          totalPageCount={Math.max(1, totalPages)}
          handlePagination={handlePagination}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
          isLoading={isLoading || isFetching}
        />
      </TableLayout>

      {/* Submission Review & Details Modal */}
      {selectedSubmissionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={() => setSelectedSubmissionId(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {isDetailLoading || !selectedSubmission ? (
              <div className="p-16 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 text-[#b88f14] animate-spin mb-3" />
                <span className="text-sm text-gray-500 font-medium">
                  Loading submission responses...
                </span>
              </div>
            ) : (
              <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2">
                {/* Header */}
                <div className="border-b border-gray-100 pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-sm font-extrabold text-[#b88f14] bg-[#b88f14]/10 px-3 py-1 rounded-full">
                      {selectedSubmission.reference_number}
                    </span>

                    <span className="font-mono text-xs text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200 font-bold">
                      Form Schema v{selectedSubmission.version_number} (Archived Snapshot)
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold text-[#2F4858]">
                    {selectedSubmission.applicant_name || "Applicant Submission"}
                  </h3>
                  <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-4">
                    <span>Category: {selectedSubmission.card?.title}</span>
                    <span>
                      Submitted:{" "}
                      {new Date(selectedSubmission.submitted_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Status Review Box */}
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Administrative Review & Decision
                    </span>
                    <button
                      type="button"
                      onClick={handleSaveStatus}
                      disabled={isUpdatingStatus}
                      className="px-4 py-1.5 rounded-lg bg-[#2F4858] hover:bg-[#1f313c] text-white text-xs font-bold shadow-sm transition disabled:opacity-50"
                    >
                      {isUpdatingStatus ? "Updating..." : "Save Status"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Application Status
                      </label>
                      <select
                        value={statusChange}
                        onChange={(e) =>
                          setStatusChange(e.target.value as SubmissionStatus)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm bg-white font-bold"
                      >
                        <option value="SUBMITTED">SUBMITTED</option>
                        <option value="UNDER_REVIEW">UNDER REVIEW</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                        Admin Review Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Internal notes or approval reasons..."
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Submitted Field Responses (Rendered by Form Section) */}
                <div className="space-y-6">
                  {responseDataBySection.map((secGroup, gIdx) => (
                    <div key={gIdx} className="space-y-3">
                      <h4 className="text-sm font-bold text-[#2F4858] border-b border-gray-100 pb-1.5 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#b88f14]" />
                        {secGroup.title}
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {secGroup.responses.map(
                          (resp: RegistrationResponse) => {
                            const val = resp.response_value;
                            const displayVal =
                              typeof val === "boolean"
                                ? val
                                  ? "Yes"
                                  : "No"
                                : Array.isArray(val)
                                ? val.join(", ")
                                : val === null || val === undefined || val === ""
                                ? "—"
                                : String(val);

                            return (
                              <div
                                key={resp.id || resp.field_key}
                                className="p-3 bg-white border border-gray-100 rounded-xl shadow-xs"
                              >
                                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                  {resp.field_label}
                                </div>
                                <div className="text-sm font-semibold text-gray-800 mt-0.5 break-words">
                                  {displayVal}
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Uploaded Documents & Media */}
                {selectedSubmission.files &&
                  selectedSubmission.files.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-sm font-bold text-[#2F4858] flex items-center gap-2">
                        <Upload className="w-4 h-4 text-[#b88f14]" />
                        Uploaded Documents & Attachments (
                        {selectedSubmission.files.length})
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {selectedSubmission.files.map((file) => {
                          const downloadUrl = `${
                            process.env.NEXT_PUBLIC_BASE_URL ||
                            "http://127.0.0.1:4000/api"
                          }/admin/registrations/files/${file.id}/download`;

                          return (
                            <div
                              key={file.id}
                              className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-200"
                            >
                              <div className="flex items-center gap-2.5 truncate">
                                <FileText className="w-5 h-5 text-[#b88f14] shrink-0" />
                                <div className="truncate">
                                  <div className="text-xs font-bold text-gray-800 truncate">
                                    {file.original_filename}
                                  </div>
                                  <div className="text-[10px] text-gray-400">
                                    {(file.file_size / 1024).toFixed(0)} KB •{" "}
                                    {file.field_key}
                                  </div>
                                </div>
                              </div>

                              <a
                                href={downloadUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded-lg bg-white border border-gray-200 text-[#b88f14] hover:bg-[#b88f14] hover:text-white transition shadow-xs"
                                title="Download File"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
