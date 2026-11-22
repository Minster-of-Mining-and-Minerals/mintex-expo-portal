"use strict";
"use client";

import React, { useState, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  useGetSponsorshipApplicationsQuery,
  useGetSponsorshipApplicationByIdQuery,
  useUpdateApplicationPaymentStatusMutation,
  useRecordSponsorshipPaymentMutation,
  useGetSponsorshipLevelsQuery,
} from "@/redux/api/sponsorshipApi";
import {
  SponsorshipApplication,
  PaymentStatus,
} from "@/redux/types/sponsorship";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import {
  Award,
  Crown,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  DollarSign,
  Download,
  Copy,
  Check,
  X,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Building2,
  Mail,
  Phone,
  User,
  CreditCard,
  Plus,
} from "lucide-react";
import { toast } from "react-toastify";

const PAYMENT_STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  PAID: { bg: "bg-green-100", text: "text-green-800", border: "border-green-200" },
  PARTIALLY_PAID: { bg: "bg-amber-100", text: "text-amber-900", border: "border-amber-200" },
  NOT_PAID: { bg: "bg-red-100", text: "text-red-700", border: "border-red-200" },
  PAYMENT_PENDING: { bg: "bg-sky-100", text: "text-sky-800", border: "border-sky-200" },
  PAYMENT_VERIFICATION_REQUIRED: { bg: "bg-violet-100", text: "text-violet-800", border: "border-violet-200" },
  REFUNDED: { bg: "bg-slate-500/20", text: "text-slate-600", border: "border-slate-500/30" },
};

const PAYMENT_METHODS = [
  "Bank Transfer (CBE)",
  "Bank Transfer (Awash)",
  "Bank Transfer (BoA)",
  "Telebirr",
  "Cheque",
  "International Wire (USD/EUR)",
  "Other",
];

export default function SponsorshipApplicationsPage() {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  // Review & Payment Modal
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<"overview" | "responses" | "files" | "payments">("overview");

  // Payment status update state
  const [editingPaymentStatus, setEditingPaymentStatus] = useState<PaymentStatus>("NOT_PAID");
  const [editingPaymentRef, setEditingPaymentRef] = useState("");
  const [editingAppStatus, setEditingAppStatus] = useState("");
  const [editingNotes, setEditingNotes] = useState("");

  // Record payment state
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("Bank Transfer (CBE)");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [payAutoVerify, setPayAutoVerify] = useState(true);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch applications
  const { data: appsData, isLoading, refetch } = useGetSponsorshipApplicationsQuery({
    level_id: levelFilter || undefined,
    payment_status: paymentStatusFilter || undefined,
    status: statusFilter || undefined,
    search: search.trim() || undefined,
    page: pageIndex + 1,
    limit: pageSize,
  });

  const handlePagination = (newPageIndex: number, newPageSize?: number) => {
    setPageIndex(newPageIndex);
    if (newPageSize) setPageSize(newPageSize);
  };

  // Fetch levels for filter dropdown
  const { data: levelsData } = useGetSponsorshipLevelsQuery({ limit: 100 });
  const sponsorshipLevels = levelsData?.data || [];

  // Fetch detailed application when selected
  const { data: detailedApp, isLoading: isDetailedLoading, refetch: refetchDetailed } =
    useGetSponsorshipApplicationByIdQuery(selectedAppId || "", {
      skip: !selectedAppId,
    });

  const [updatePaymentStatusMutation, { isLoading: isUpdatingStatus }] =
    useUpdateApplicationPaymentStatusMutation();
  const [recordPaymentMutation, { isLoading: isRecordingPayment }] =
    useRecordSponsorshipPaymentMutation();

  const applications = appsData?.data || [];
  const pagination = appsData?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 };

  // Sync modal state when detailedApp is loaded
  React.useEffect(() => {
    if (detailedApp) {
      setEditingPaymentStatus(detailedApp.payment_status || "NOT_PAID");
      setEditingPaymentRef(detailedApp.payment_reference || "");
      setEditingAppStatus(detailedApp.status || "SUBMITTED");
      setEditingNotes(detailedApp.notes || "");
      setPayAmount(String(Math.max(0, (detailedApp.required_amount_snapshot || 0) - (detailedApp.total_paid || 0))));
    }
  }, [detailedApp]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success("Reference copied!");
  };

  const handleExportCsv = () => {
    const query = new URLSearchParams();
    if (levelFilter) query.set("level_id", levelFilter);
    if (paymentStatusFilter) query.set("payment_status", paymentStatusFilter);
    if (statusFilter) query.set("status", statusFilter);

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : "";

    const url = `${baseUrl}/admin/sponsorship-applications/export?${query.toString()}`;
    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", `sponsorship_applications_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSavePaymentStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId) return;

    try {
      await updatePaymentStatusMutation({
        id: selectedAppId,
        payment_status: editingPaymentStatus,
        payment_reference: editingPaymentRef.trim() || undefined,
        application_status: editingAppStatus || undefined,
        notes: editingNotes.trim() || undefined,
      }).unwrap();

      toast.success("Payment status updated successfully");
      refetch();
      refetchDetailed();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || "Failed to update payment status");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !payAmount || parseFloat(payAmount) <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    try {
      await recordPaymentMutation({
        id: selectedAppId,
        payload: {
          amount: parseFloat(payAmount),
          currency: detailedApp?.currency_snapshot || "ETB",
          payment_method: payMethod,
          transaction_reference: payRef.trim() || undefined,
          notes: payNotes.trim() || undefined,
          auto_verify: payAutoVerify,
        },
      }).unwrap();

      toast.success("Payment transaction recorded successfully");
      setPayRef("");
      setPayNotes("");
      refetch();
      refetchDetailed();
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(errorObj?.data?.message || "Failed to record payment");
    }
  };

  // Table Columns Definition
  const columns = useMemo<ColumnDef<SponsorshipApplication>[]>(
    () => [
      {
        id: "reference",
        header: "Reference Code",
        cell: ({ row }) => {
          const app = row.original;
          const isCopied = copiedId === app.id;
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-primary bg-slate-100 px-2.5 py-1 rounded-md border border-border">
                {app.reference_number}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(app.reference_number, app.id)}
                className="text-slate-500 hover:text-primary transition cursor-pointer"
                title="Copy reference code"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-green-800" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          );
        },
      },
      {
        id: "organization",
        header: "Applicant / Organization",
        cell: ({ row }) => {
          const app = row.original;
          return (
            <div>
              <div className="font-bold text-slate-900 text-sm">
                {app.applicant_company || app.applicant_name}
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <span>{app.applicant_name}</span>
                {app.applicant_email && <span>• {app.applicant_email}</span>}
              </div>
            </div>
          );
        },
      },
      {
        id: "level",
        header: "Selected Level",
        cell: ({ row }) => {
          const app = row.original;
          const levelName = app.sponsorshipLevel?.name || "General Sponsor";
          const iconName = app.sponsorshipLevel?.icon || "Award";
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-primary border border-border">
              <DynamicIcon name={iconName} className="w-3.5 h-3.5" />
              {levelName}
            </span>
          );
        },
      },
      {
        id: "required_payment",
        header: "Authoritative Amount",
        cell: ({ row }) => {
          const app = row.original;
          const amount = app.required_amount_snapshot ?? app.sponsorshipLevel?.amount ?? 0;
          const currency = app.currency_snapshot || app.sponsorshipLevel?.currency || "ETB";
          const totalPaid = app.total_paid || 0;
          return (
            <div>
              <div className="font-bold text-primary text-sm tabular-nums">
                {currency} {Number(amount).toLocaleString()}
              </div>
              {totalPaid > 0 && (
                <div className="text-[11px] font-semibold text-green-800">
                  Paid: {currency} {Number(totalPaid).toLocaleString()}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "payment_status",
        header: "Payment Status",
        cell: ({ row }) => {
          const pStatus = row.original.payment_status || "NOT_PAID";
          const styling = PAYMENT_STATUS_COLORS[pStatus] || {
            bg: "bg-slate-500/20",
            text: "text-slate-600",
            border: "border-slate-500/30",
          };
          return (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${styling.bg} ${styling.text} ${styling.border}`}
            >
              {pStatus.replace(/_/g, " ")}
            </span>
          );
        },
      },
      {
        id: "app_status",
        header: "Review Status",
        cell: ({ row }) => {
          const s = row.original.status || "SUBMITTED";
          const statusColors: Record<string, string> = {
            APPROVED: "bg-green-100 text-green-800 border-green-200",
            UNDER_REVIEW: "bg-sky-100 text-sky-800 border-sky-200",
            SUBMITTED: "bg-amber-100 text-amber-900 border-amber-200",
            REJECTED: "bg-red-100 text-red-700 border-red-200",
          };
          return (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                statusColors[s] || "bg-slate-500/20 text-slate-600 border-slate-500/30"
              }`}
            >
              {s.replace(/_/g, " ")}
            </span>
          );
        },
      },
      {
        id: "submitted_at",
        header: "Submission Date",
        cell: ({ row }) => {
          const d = row.original.submitted_at;
          return (
            <div className="text-xs text-slate-500">
              {d ? new Date(d).toLocaleDateString() : "—"}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const app = row.original;
          return (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setSelectedAppId(app.id);
                  setModalTab("overview");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-bold border border-border transition cursor-pointer bg-primary hover:bg-primary/90"
              >
                <DollarSign className="w-3.5 h-3.5 text-slate-900" />
                Review & Payment
              </button>
            </div>
          );
        },
      },
    ],
    [copiedId]
  );

  return (
    <div className="w-full space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-golden-deep bg-amber-50 px-3 py-1 rounded-full mb-1">
            <Award className="w-3.5 h-3.5 text-primary" />
            Corporate Applications
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Sponsorship Applications
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review corporate sponsor submissions, verify authoritative pricing snapshots, and record payment transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-slate-900 bg-background hover:bg-slate-50 hover:border-slate-400 text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-primary" />
          Export Applications (CSV)
        </button>
      </div>

      {/* Main Table Layout */}
      <TableLayout
        title="Sponsorship Applications"
        description="Filter by selected sponsorship level, payment status, or review status."
      >
        <div className="p-4 bg-card border-b border-border flex flex-wrap gap-3 items-center justify-between">
          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="Search reference, company, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIndex(0);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-border bg-card text-slate-900 placeholder:text-slate-500 text-sm focus:border-ring outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Level Filter */}
            <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPageIndex(0);
              }}
              className="px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-card text-slate-900 outline-none cursor-pointer"
            >
              <option value="">All Sponsorship Levels</option>
              {sponsorshipLevels.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.name} ({lvl.currency} {Number(lvl.amount).toLocaleString()})
                </option>
              ))}
            </select>

            {/* Payment Status Filter */}
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
                setPageIndex(0);
              }}
              className="px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-card text-slate-900 outline-none cursor-pointer"
            >
              <option value="">All Payment Statuses</option>
              <option value="NOT_PAID">Not Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
              <option value="PAYMENT_PENDING">Payment Pending</option>
              <option value="PAYMENT_VERIFICATION_REQUIRED">Verification Required</option>
              <option value="REFUNDED">Refunded</option>
            </select>

            {/* Application Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPageIndex(0);
              }}
              className="px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-card text-slate-900 outline-none cursor-pointer"
            >
              <option value="">All Review Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns as ColumnDef<any, any>[]}
          data={applications}
          isLoading={isLoading}
          totalPageCount={Math.max(1, pagination.totalPages)}
          handlePagination={handlePagination}
          tablePageSize={pageSize}
          currentIndex={pageIndex}
        />
      </TableLayout>

      {/* Application Review & Payment Management Modal */}
      {selectedAppId && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card rounded-xl border border-border w-full max-w-4xl overflow-hidden my-8 text-slate-900 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-border text-slate-900 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-xs text-primary font-medium">
                  Sponsorship Review & Payment Verification
                </span>
                <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                  {detailedApp?.applicant_company || detailedApp?.applicant_name || "Application Details"}
                  {detailedApp?.reference_number && (
                    <span className="text-xs font-mono font-normal bg-slate-100 px-2.5 py-0.5 rounded-full text-primary border border-border">
                      {detailedApp.reference_number}
                    </span>
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-100 text-slate-900 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Navigation */}
            <div className="flex border-b border-border bg-card px-6 pt-3 gap-2 overflow-x-auto">
              {[
                { id: "overview", label: "Application & Snapshot" },
                { id: "responses", label: `Form Responses (${detailedApp?.responses?.length || 0})` },
                { id: "files", label: `Uploaded Files (${detailedApp?.files?.length || 0})` },
                { id: "payments", label: `Payment Transactions (${detailedApp?.payments?.length || 0})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id as any)}
                  className={`px-4 py-2.5 rounded-t-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    modalTab === tab.id
                      ? "text-white bg-primary hover:bg-primary/90"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Modal Content */}
            <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              {isDetailedLoading ? (
                <div className="p-16 flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
                  <div className="text-sm text-slate-500">Loading complete application details...</div>
                </div>
              ) : detailedApp ? (
                <>
                  {/* TAB 1: OVERVIEW & PRICE SNAPSHOT */}
                  {modalTab === "overview" && (
                    <div className="space-y-6">
                      {/* Price Snapshot Card */}
                      <div className="bg-card text-slate-900 p-6 rounded-xl border border-border shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="text-[11px] uppercase text-primary font-bold mb-1">
                            Authoritative Selected Package Snapshot
                          </div>
                          <div className="text-2xl font-bold text-slate-900 tabular-nums">
                            {detailedApp.sponsorshipLevel?.name || "Official Sponsorship Level"}
                          </div>
                          {detailedApp.payment_terms_snapshot && (
                            <div className="text-xs text-slate-600 mt-2 max-w-md">
                              <span className="font-bold text-primary">Snapshot Terms: </span>
                              {detailedApp.payment_terms_snapshot}
                            </div>
                          )}
                        </div>

                        <div className="sm:text-right">
                          <div className="text-xs text-slate-500 font-medium mb-0.5">
                            Required Amount At Submission
                          </div>
                          <div className="text-2xl sm:text-[28px] font-bold text-primary tabular-nums">
                            {detailedApp.currency_snapshot || "ETB"}{" "}
                            {Number(detailedApp.required_amount_snapshot || 0).toLocaleString()}
                          </div>
                          <div className="text-xs text-green-800 font-bold mt-1">
                            Total Verified Paid: {detailedApp.currency_snapshot || "ETB"}{" "}
                            {Number(detailedApp.total_paid || 0).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Applicant Contact Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-card border border-border">
                          <div className="text-xs text-slate-500 font-medium mb-2">Corporate Info</div>
                          <div className="text-sm font-bold text-slate-900">
                            {detailedApp.applicant_company || "—"}
                          </div>
                          <div className="text-xs text-slate-600 mt-1">
                            Contact Person: {detailedApp.applicant_name}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-card border border-border">
                          <div className="text-xs text-slate-500 font-medium mb-2">Contact Channels</div>
                          <div className="text-xs text-slate-600 flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-primary" />
                            <span>{detailedApp.applicant_email || "—"}</span>
                          </div>
                          <div className="text-xs text-slate-600 flex items-center gap-2 mt-1">
                            <Phone className="w-3.5 h-3.5 text-primary" />
                            <span>{detailedApp.applicant_phone || "—"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Update Payment Status Form */}
                      <form onSubmit={handleSavePaymentStatus} className="bg-card p-3 sm:p-4 rounded-xl border border-border space-y-4">
                        <div className="text-xs font-medium text-primary">
                          Manage Application & Payment Status
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Payment Status
                            </label>
                            <select
                              value={editingPaymentStatus}
                              onChange={(e) => setEditingPaymentStatus(e.target.value as PaymentStatus)}
                              className="w-full px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-background text-slate-900 outline-none cursor-pointer"
                            >
                              <option value="NOT_PAID">Not Paid</option>
                              <option value="PARTIALLY_PAID">Partially Paid</option>
                              <option value="PAID">Paid (Full)</option>
                              <option value="PAYMENT_PENDING">Payment Pending</option>
                              <option value="PAYMENT_VERIFICATION_REQUIRED">Verification Required</option>
                              <option value="REFUNDED">Refunded</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Review / Application Status
                            </label>
                            <select
                              value={editingAppStatus}
                              onChange={(e) => setEditingAppStatus(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-border text-xs font-semibold bg-background text-slate-900 outline-none cursor-pointer"
                            >
                              <option value="SUBMITTED">Submitted</option>
                              <option value="UNDER_REVIEW">Under Review</option>
                              <option value="APPROVED">Approved</option>
                              <option value="REJECTED">Rejected</option>
                              <option value="CANCELLED">Cancelled</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Payment Reference / Receipt No.
                            </label>
                            <input
                              type="text"
                              value={editingPaymentRef}
                              onChange={(e) => setEditingPaymentRef(e.target.value)}
                              placeholder="e.g. CBE-TXN-984394"
                              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-primary mb-1">
                            Reviewer Internal Notes
                          </label>
                          <textarea
                            rows={2}
                            value={editingNotes}
                            onChange={(e) => setEditingNotes(e.target.value)}
                            placeholder="Add administrative review notes..."
                            className="w-full px-3 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs outline-none resize-none"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={isUpdatingStatus}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-bold shadow border border-border transition cursor-pointer bg-primary hover:bg-primary/90"
                          >
                            {isUpdatingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Save Status Updates
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* TAB 2: FORM RESPONSES */}
                  {modalTab === "responses" && (
                    <div className="space-y-4">
                      <div className="text-xs font-medium text-slate-500">
                        Dynamic Field Submissions
                      </div>
                      {detailedApp.responses && detailedApp.responses.length > 0 ? (
                        <div className="divide-y divide-border rounded-xl border border-border overflow-hidden bg-card shadow-sm">
                          {detailedApp.responses.map((resp) => (
                            <div key={resp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-slate-900">{resp.field_label || resp.field_key}</div>
                                <div className="text-[10px] text-slate-500 font-mono">key: {resp.field_key} ({resp.field_type})</div>
                              </div>
                              <div className="text-xs font-semibold text-slate-900 bg-background px-3 py-1.5 rounded-lg border border-border max-w-md break-words">
                                {typeof resp.response_value === "boolean"
                                  ? resp.response_value ? "Yes / Confirmed" : "No"
                                  : Array.isArray(resp.response_value)
                                  ? resp.response_value.join(", ")
                                  : String(resp.response_value ?? "—")}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                          No dynamic responses recorded for this registration.
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: UPLOADED FILES */}
                  {modalTab === "files" && (
                    <div className="space-y-4">
                      <div className="text-xs font-medium text-slate-500">
                        Submitted Attachments & Documents
                      </div>
                      {detailedApp.files && detailedApp.files.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {detailedApp.files.map((file) => (
                            <div
                              key={file.id}
                              className="p-4 rounded-xl bg-card border border-border shadow-sm flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="w-10 h-10 rounded-xl bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="overflow-hidden">
                                  <div className="text-xs font-bold text-slate-900 truncate" title={file.original_filename}>
                                    {file.original_filename}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {(file.file_size / 1024).toFixed(1)} KB • {file.field_key}
                                  </div>
                                </div>
                              </div>

                              <a
                                href={file.public_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-primary hover:bg-slate-50 rounded-lg transition"
                                title="Download File"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                          No files were uploaded with this application.
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: PAYMENT TRANSACTIONS */}
                  {modalTab === "payments" && (
                    <div className="space-y-6">
                      {/* Record New Payment Form */}
                      <form onSubmit={handleRecordPayment} className="p-3 sm:p-4 bg-card rounded-xl border border-border space-y-4">
                        <div className="text-xs font-medium text-primary flex items-center gap-2">
                          <Plus className="w-4 h-4 text-primary" />
                          Record New Payment Transaction
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Payment Amount *
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              step="any"
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              placeholder="Amount paid"
                              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs outline-none font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Payment Method
                            </label>
                            <select
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-border text-xs bg-background text-slate-900 outline-none cursor-pointer"
                            >
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-primary mb-1">
                              Transaction Reference
                            </label>
                            <input
                              type="text"
                              value={payRef}
                              onChange={(e) => setPayRef(e.target.value)}
                              placeholder="e.g. Bank slip or transaction ID"
                              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-slate-900 placeholder:text-slate-500 text-xs outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={payAutoVerify}
                              onChange={(e) => setPayAutoVerify(e.target.checked)}
                              className="w-4 h-4 text-green-700 rounded"
                            />
                            <span className="text-xs font-bold text-slate-600">
                              Verify & Confirm Transaction Immediately
                            </span>
                          </label>

                          <button
                            type="submit"
                            disabled={isRecordingPayment}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-xs font-bold shadow border border-border transition cursor-pointer bg-primary hover:bg-primary/90"
                          >
                            {isRecordingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Record Transaction
                          </button>
                        </div>
                      </form>

                      {/* Payment History Table */}
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-slate-500">
                          Payment History Records
                        </div>
                        {detailedApp.payments && detailedApp.payments.length > 0 ? (
                          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden bg-card shadow-sm">
                            {detailedApp.payments.map((p) => (
                              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <div className="text-sm font-bold text-primary tabular-nums">
                                    {p.currency} {Number(p.amount).toLocaleString()}
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5">
                                    Method: {p.payment_method} {p.transaction_reference && `• Ref: ${p.transaction_reference}`}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    Date: {new Date(p.created_at).toLocaleString()}
                                  </div>
                                </div>

                                <div className="text-right">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                                      p.payment_status === "VERIFIED"
                                        ? "bg-green-100 text-green-800 border-green-200"
                                        : "bg-amber-100 text-amber-900 border-amber-200"
                                    }`}
                                  >
                                    {p.payment_status}
                                  </span>
                                  {p.verifier && (
                                    <div className="text-[10px] text-slate-500 mt-1">
                                      Verified by {p.verifier.email}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                            No payment transactions recorded yet. Record a transaction above.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
