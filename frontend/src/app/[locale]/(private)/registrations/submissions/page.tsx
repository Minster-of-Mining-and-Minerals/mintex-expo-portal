"use client";

import React, { useState } from "react";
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
import {
  Search,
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

const STATUS_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  SUBMITTED: { label: "Submitted", color: "bg-blue-50 text-blue-700 border-blue-200", dot: "bg-blue-500" },
  UNDER_REVIEW: { label: "Under Review", color: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  APPROVED: { label: "Approved", color: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  REJECTED: { label: "Rejected", color: "bg-red-50 text-red-700 border-red-200", dot: "bg-red-500" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-600 border-gray-200", dot: "bg-gray-400" },
};

type SubmissionStatus = "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED";

export default function SubmittedRegistrationsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [cardFilter, setCardFilter] = useState("");
  const [formFilter, setFormFilter] = useState("");
  const [page, setPage] = useState(1);

  // Detail Modal State
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [statusChange, setStatusChange] = useState<SubmissionStatus>("SUBMITTED");
  const [reviewNotes, setReviewNotes] = useState("");
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const { data: submissionsData, isLoading, refetch } = useGetRegistrationSubmissionsQuery({
    search: search.trim() || undefined,
    status: statusFilter || undefined,
    card_id: cardFilter || undefined,
    form_id: formFilter || undefined,
    page,
    limit: 15,
  });

  const { data: cardsData } = useGetRegistrationCardsQuery({ limit: 100 });
  const { data: formsData } = useGetRegistrationFormsQuery({ limit: 100 });

  const { data: selectedSubmission, isLoading: isDetailLoading } =
    useGetRegistrationSubmissionByIdQuery(selectedSubmissionId!, {
      skip: !selectedSubmissionId,
    });

  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateRegistrationSubmissionStatusMutation();

  const submissions = submissionsData?.data || [];
  const cards = cardsData?.data || [];
  const forms = formsData?.data || [];
  const totalPages = submissionsData?.pagination?.totalPages || 1;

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
    const backendUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:4000/api";
    const url = `${backendUrl}/admin/registrations/export?format=csv${
      cardFilter ? `&card_id=${cardFilter}` : ""
    }${statusFilter ? `&status=${statusFilter}` : ""}`;

    window.open(url, "_blank");
  };

  // Group responses by section if form schema is available
  const responseDataBySection = React.useMemo(() => {
    if (!selectedSubmission) return [];
    const responses = selectedSubmission.responses || [];
    const schema = selectedSubmission.formVersion?.schema_definition;

    if (!schema?.sections || schema.sections.length === 0) {
      return [{ title: "Submitted Responses", responses }];
    }

    return schema.sections
      .map((sec) => {
        const secFieldKeys = new Set(sec.fields?.map((f) => f.key) || []);
        const matchedResponses = responses.filter((r) => secFieldKeys.has(r.field_key));
        return {
          title: sec.title,
          description: sec.description,
          responses: matchedResponses,
        };
      })
      .filter((g) => g.responses.length > 0);
  }, [selectedSubmission]);

  return (
    <div className="space-y-8 p-6 md:p-8 max-w-[1400px] mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#b88f14] uppercase tracking-wider bg-[#b88f14]/10 px-3 py-1 rounded-full mb-1">
            <FileCheck className="w-3.5 h-3.5" />
            Applicant Submissions
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#2F4858] tracking-tight">
            Submitted Registrations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review applicant profiles, inspect submitted responses with historic form versions, and update approval statuses.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#b88f14]" />
          Export to CSV
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search ref #, name, email, company..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#b88f14] focus:ring-2 focus:ring-[#b88f14]/20 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Card Filter */}
          <select
            value={cardFilter}
            onChange={(e) => {
              setCardFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white outline-none focus:border-[#b88f14] cursor-pointer"
          >
            <option value="">All Categories / Cards</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          {/* Form Filter */}
          <select
            value={formFilter}
            onChange={(e) => {
              setFormFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white outline-none focus:border-[#b88f14] cursor-pointer"
          >
            <option value="">All Assigned Forms</option>
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm bg-white outline-none focus:border-[#b88f14] cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#b88f14] animate-spin mb-3" />
            <div className="text-sm text-gray-500 font-medium">Loading submissions...</div>
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-16 text-center">
            <FileCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">No submissions found</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Submissions from the public registration portal will appear here in real-time.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/75 text-gray-600 text-[11px] uppercase tracking-wider font-bold">
                  <th className="py-4 px-6">Ref Number</th>
                  <th className="py-4 px-6">Applicant & Organization</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Form Version</th>
                  <th className="py-4 px-6">Submission Date</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {submissions.map((sub) => {
                  const statusInfo = STATUS_CONFIG[sub.status] || {
                    label: sub.status,
                    color: "bg-gray-100 text-gray-700",
                    dot: "bg-gray-400",
                  };

                  return (
                    <tr key={sub.id} className="hover:bg-gray-50/60 transition-colors">
                      {/* Ref Number */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1.5 font-mono font-extrabold text-[#2F4858]">
                          <span>{sub.reference_number}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(sub.reference_number)}
                            className="p-1 text-gray-400 hover:text-[#b88f14] transition"
                            title="Copy Ref Number"
                          >
                            {copiedRef === sub.reference_number ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Applicant & Organization */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-gray-800">
                          {sub.applicant_name || "Applicant"}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {sub.applicant_company || sub.applicant_email || "—"}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <DynamicIcon name={sub.card?.icon || "ClipboardList"} className="w-4 h-4 text-[#b88f14]" />
                          <span className="font-semibold text-gray-700">
                            {sub.card?.title || "Registration"}
                          </span>
                        </div>
                      </td>

                      {/* Version Snapshot */}
                      <td className="py-4 px-6 font-mono text-xs">
                        <span className="bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
                          v{sub.version_number}
                        </span>
                      </td>

                      {/* Submitted At */}
                      <td className="py-4 px-6 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(sub.submitted_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${statusInfo.color}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(sub)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F4858] hover:bg-[#1f313c] text-white text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Submission Review Modal */}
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
                <span className="text-sm text-gray-500">Loading submission responses...</span>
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
                    <span>Submitted: {new Date(selectedSubmission.submitted_at).toLocaleString()}</span>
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
                        onChange={(e) => setStatusChange(e.target.value as SubmissionStatus)}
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
                        {secGroup.responses.map((resp: RegistrationResponse) => {
                          const val = resp.response_value;
                          const displayVal =
                            typeof val === "boolean"
                              ? val ? "Yes" : "No"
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
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Uploaded Documents & Media */}
                {selectedSubmission.files && selectedSubmission.files.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-gray-100">
                    <h4 className="text-sm font-bold text-[#2F4858] flex items-center gap-2">
                      <Upload className="w-4 h-4 text-[#b88f14]" />
                      Uploaded Documents & Attachments ({selectedSubmission.files.length})
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedSubmission.files.map((file) => {
                        const downloadUrl = `${
                          process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:4000/api"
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
                                  {(file.file_size / 1024).toFixed(0)} KB • {file.field_key}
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
    </div>
  );
}
