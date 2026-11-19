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
  PAID: { bg: "bg-emerald-500/20", text: "text-emerald-300", border: "border-emerald-500/30" },
  PARTIALLY_PAID: { bg: "bg-amber-500/20", text: "text-amber-300", border: "border-amber-500/30" },
  NOT_PAID: { bg: "bg-rose-500/20", text: "text-rose-300", border: "border-rose-500/30" },
  PAYMENT_PENDING: { bg: "bg-blue-500/20", text: "text-blue-300", border: "border-blue-500/30" },
  PAYMENT_VERIFICATION_REQUIRED: { bg: "bg-purple-500/20", text: "text-purple-300", border: "border-purple-500/30" },
  REFUNDED: { bg: "bg-gray-500/20", text: "text-gray-300", border: "border-gray-500/30" },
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
              <span className="font-mono text-xs font-bold text-[#F0D77A] bg-[rgba(212,175,55,0.15)] px-2.5 py-1 rounded-md border border-[rgba(212,175,55,0.3)]">
                {app.reference_number}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(app.reference_number, app.id)}
                className="text-[#9CA3AF] hover:text-[#F0D77A] transition cursor-pointer"
                title="Copy reference code"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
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
              <div className="font-bold text-white text-sm">
                {app.applicant_company || app.applicant_name}
              </div>
              <div className="text-xs text-[#9CA3AF] flex items-center gap-1.5 mt-0.5">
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[rgba(212,175,55,0.15)] text-[#F0D77A] border border-[rgba(212,175,55,0.3)]">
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
              <div className="font-black text-[#F0D77A] text-sm">
                {currency} {Number(amount).toLocaleString()}
              </div>
              {totalPaid > 0 && (
                <div className="text-[11px] font-semibold text-emerald-400">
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
            bg: "bg-gray-500/20",
            text: "text-gray-300",
            border: "border-gray-500/30",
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
            APPROVED: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
            UNDER_REVIEW: "bg-blue-500/20 text-blue-300 border-blue-500/30",
            SUBMITTED: "bg-amber-500/20 text-amber-300 border-amber-500/30",
            REJECTED: "bg-rose-500/20 text-rose-300 border-rose-500/30",
          };
          return (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                statusColors[s] || "bg-gray-500/20 text-gray-300 border-gray-500/30"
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
            <div className="text-xs text-[#9CA3AF]">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-xs font-bold shadow-md border border-[rgba(212,175,55,0.4)] transition cursor-pointer"
              >
                <DollarSign className="w-3.5 h-3.5 text-white" />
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
    <div className="w-full space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#b88f14] uppercase tracking-wider bg-[#b88f14]/10 px-3 py-1 rounded-full mb-1">
            <Award className="w-3.5 h-3.5 text-[#F0D77A]" />
            Corporate Applications
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Sponsorship Applications
          </h1>
          <p className="text-sm text-[#D1D5DB] mt-1">
            Review corporate sponsor submissions, verify authoritative pricing snapshots, and record payment transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[rgba(212,175,55,0.35)] text-white bg-[#0A1628]/80 hover:bg-[rgba(212,175,55,0.15)] hover:border-[#D4AF37] text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#F0D77A]" />
          Export Applications (CSV)
        </button>
      </div>

      {/* Main Table Layout */}
      <TableLayout
        title="Sponsorship Applications"
        description="Filter by selected sponsorship level, payment status, or review status."
      >
        <div className="p-4 bg-[#0D1829] border-b border-[rgba(212,175,55,0.25)] flex flex-wrap gap-3 items-center justify-between">
          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="Search reference, company, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIndex(0);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white placeholder:text-[#9CA3AF] text-sm focus:border-[#D4AF37] outline-none"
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
              className="px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs font-semibold bg-[#07101E] text-white outline-none cursor-pointer"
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
              className="px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs font-semibold bg-[#07101E] text-white outline-none cursor-pointer"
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
              className="px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs font-semibold bg-[#07101E] text-white outline-none cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0D1829] rounded-3xl shadow-2xl border border-[rgba(212,175,55,0.35)] w-full max-w-4xl overflow-hidden my-8 text-white animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-[#132238] to-[#0A1628] border-b border-[rgba(212,175,55,0.25)] text-white flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#F0D77A] font-bold">
                  Sponsorship Review & Payment Verification
                </span>
                <h3 className="text-xl font-bold flex items-center gap-2 text-white">
                  {detailedApp?.applicant_company || detailedApp?.applicant_name || "Application Details"}
                  {detailedApp?.reference_number && (
                    <span className="text-xs font-mono font-normal bg-[rgba(212,175,55,0.15)] px-2.5 py-0.5 rounded-full text-[#F0D77A] border border-[rgba(212,175,55,0.3)]">
                      {detailedApp.reference_number}
                    </span>
                  )}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Navigation */}
            <div className="flex border-b border-[rgba(212,175,55,0.2)] bg-[#07101E] px-6 pt-3 gap-2 overflow-x-auto">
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
                      ? "bg-gradient-to-r from-[#D4AF37] to-[#C5A028] text-white shadow-md"
                      : "text-[#9CA3AF] hover:text-white hover:bg-[rgba(212,175,55,0.1)]"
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
                  <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin mb-3" />
                  <div className="text-sm text-[#9CA3AF]">Loading complete application details...</div>
                </div>
              ) : detailedApp ? (
                <>
                  {/* TAB 1: OVERVIEW & PRICE SNAPSHOT */}
                  {modalTab === "overview" && (
                    <div className="space-y-6">
                      {/* Price Snapshot Card */}
                      <div className="bg-[#07101E] text-white p-6 rounded-3xl border border-[rgba(212,175,55,0.35)] shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#F0D77A] font-bold mb-1">
                            Authoritative Selected Package Snapshot
                          </div>
                          <div className="text-2xl font-black text-white">
                            {detailedApp.sponsorshipLevel?.name || "Official Sponsorship Level"}
                          </div>
                          {detailedApp.payment_terms_snapshot && (
                            <div className="text-xs text-[#D1D5DB] mt-2 max-w-md">
                              <span className="font-bold text-[#F0D77A]">Snapshot Terms: </span>
                              {detailedApp.payment_terms_snapshot}
                            </div>
                          )}
                        </div>

                        <div className="sm:text-right">
                          <div className="text-xs uppercase tracking-wider text-[#9CA3AF] font-bold mb-0.5">
                            Required Amount At Submission
                          </div>
                          <div className="text-3xl font-black text-[#F0D77A]">
                            {detailedApp.currency_snapshot || "ETB"}{" "}
                            {Number(detailedApp.required_amount_snapshot || 0).toLocaleString()}
                          </div>
                          <div className="text-xs text-emerald-400 font-bold mt-1">
                            Total Verified Paid: {detailedApp.currency_snapshot || "ETB"}{" "}
                            {Number(detailedApp.total_paid || 0).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Applicant Contact Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-[#07101E] border border-[rgba(212,175,55,0.2)]">
                          <div className="text-xs uppercase text-[#9CA3AF] font-bold mb-2">Corporate Info</div>
                          <div className="text-sm font-bold text-white">
                            {detailedApp.applicant_company || "—"}
                          </div>
                          <div className="text-xs text-[#D1D5DB] mt-1">
                            Contact Person: {detailedApp.applicant_name}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#07101E] border border-[rgba(212,175,55,0.2)]">
                          <div className="text-xs uppercase text-[#9CA3AF] font-bold mb-2">Contact Channels</div>
                          <div className="text-xs text-[#D1D5DB] flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-[#F0D77A]" />
                            <span>{detailedApp.applicant_email || "—"}</span>
                          </div>
                          <div className="text-xs text-[#D1D5DB] flex items-center gap-2 mt-1">
                            <Phone className="w-3.5 h-3.5 text-[#F0D77A]" />
                            <span>{detailedApp.applicant_phone || "—"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Update Payment Status Form */}
                      <form onSubmit={handleSavePaymentStatus} className="bg-[#07101E] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-sm space-y-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#F0D77A]">
                          Manage Application & Payment Status
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                              Payment Status
                            </label>
                            <select
                              value={editingPaymentStatus}
                              onChange={(e) => setEditingPaymentStatus(e.target.value as PaymentStatus)}
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs font-semibold bg-[#0A1628] text-white outline-none cursor-pointer"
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
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                              Review / Application Status
                            </label>
                            <select
                              value={editingAppStatus}
                              onChange={(e) => setEditingAppStatus(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs font-semibold bg-[#0A1628] text-white outline-none cursor-pointer"
                            >
                              <option value="SUBMITTED">Submitted</option>
                              <option value="UNDER_REVIEW">Under Review</option>
                              <option value="APPROVED">Approved</option>
                              <option value="REJECTED">Rejected</option>
                              <option value="CANCELLED">Cancelled</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                              Payment Reference / Receipt No.
                            </label>
                            <input
                              type="text"
                              value={editingPaymentRef}
                              onChange={(e) => setEditingPaymentRef(e.target.value)}
                              placeholder="e.g. CBE-TXN-984394"
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#0A1628] text-white placeholder:text-[#9CA3AF] text-xs outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                            Reviewer Internal Notes
                          </label>
                          <textarea
                            rows={2}
                            value={editingNotes}
                            onChange={(e) => setEditingNotes(e.target.value)}
                            placeholder="Add administrative review notes..."
                            className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#0A1628] text-white placeholder:text-[#9CA3AF] text-xs outline-none resize-none"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={isUpdatingStatus}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-xs font-bold shadow border border-[rgba(212,175,55,0.4)] transition cursor-pointer"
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
                      <div className="text-xs font-bold uppercase text-[#9CA3AF]">
                        Dynamic Field Submissions
                      </div>
                      {detailedApp.responses && detailedApp.responses.length > 0 ? (
                        <div className="divide-y divide-[rgba(212,175,55,0.15)] rounded-2xl border border-[rgba(212,175,55,0.25)] overflow-hidden bg-[#07101E] shadow-sm">
                          {detailedApp.responses.map((resp) => (
                            <div key={resp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">{resp.field_label || resp.field_key}</div>
                                <div className="text-[10px] text-[#9CA3AF] font-mono">key: {resp.field_key} ({resp.field_type})</div>
                              </div>
                              <div className="text-xs font-semibold text-white bg-[#0A1628] px-3 py-1.5 rounded-lg border border-[rgba(212,175,55,0.2)] max-w-md break-words">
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
                        <div className="p-8 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-2xl">
                          No dynamic responses recorded for this registration.
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: UPLOADED FILES */}
                  {modalTab === "files" && (
                    <div className="space-y-4">
                      <div className="text-xs font-bold uppercase text-[#9CA3AF]">
                        Submitted Attachments & Documents
                      </div>
                      {detailedApp.files && detailedApp.files.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {detailedApp.files.map((file) => (
                            <div
                              key={file.id}
                              className="p-4 rounded-2xl bg-[#07101E] border border-[rgba(212,175,55,0.25)] shadow-sm flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="overflow-hidden">
                                  <div className="text-xs font-bold text-white truncate" title={file.original_filename}>
                                    {file.original_filename}
                                  </div>
                                  <div className="text-[10px] text-[#9CA3AF]">
                                    {(file.file_size / 1024).toFixed(1)} KB • {file.field_key}
                                  </div>
                                </div>
                              </div>

                              <a
                                href={file.public_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-[#F0D77A] hover:bg-[rgba(212,175,55,0.15)] rounded-lg transition"
                                title="Download File"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-2xl">
                          No files were uploaded with this application.
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: PAYMENT TRANSACTIONS */}
                  {modalTab === "payments" && (
                    <div className="space-y-6">
                      {/* Record New Payment Form */}
                      <form onSubmit={handleRecordPayment} className="p-5 bg-[#07101E] rounded-2xl border border-[rgba(212,175,55,0.25)] space-y-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#F0D77A] flex items-center gap-2">
                          <Plus className="w-4 h-4 text-[#F0D77A]" />
                          Record New Payment Transaction
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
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
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#0A1628] text-white placeholder:text-[#9CA3AF] text-xs outline-none font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                              Payment Method
                            </label>
                            <select
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] text-xs bg-[#0A1628] text-white outline-none cursor-pointer"
                            >
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#F0D77A] mb-1">
                              Transaction Reference
                            </label>
                            <input
                              type="text"
                              value={payRef}
                              onChange={(e) => setPayRef(e.target.value)}
                              placeholder="e.g. Bank slip or transaction ID"
                              className="w-full px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#0A1628] text-white placeholder:text-[#9CA3AF] text-xs outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={payAutoVerify}
                              onChange={(e) => setPayAutoVerify(e.target.checked)}
                              className="w-4 h-4 text-emerald-500 rounded"
                            />
                            <span className="text-xs font-bold text-[#D1D5DB]">
                              Verify & Confirm Transaction Immediately
                            </span>
                          </label>

                          <button
                            type="submit"
                            disabled={isRecordingPayment}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#C5A028] hover:from-[#C5A028] hover:to-[#A88419] text-white text-xs font-bold shadow border border-[rgba(212,175,55,0.4)] transition cursor-pointer"
                          >
                            {isRecordingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Record Transaction
                          </button>
                        </div>
                      </form>

                      {/* Payment History Table */}
                      <div className="space-y-3">
                        <div className="text-xs font-bold uppercase text-[#9CA3AF]">
                          Payment History Records
                        </div>
                        {detailedApp.payments && detailedApp.payments.length > 0 ? (
                          <div className="divide-y divide-[rgba(212,175,55,0.15)] rounded-2xl border border-[rgba(212,175,55,0.25)] overflow-hidden bg-[#07101E] shadow-sm">
                            {detailedApp.payments.map((p) => (
                              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <div className="text-sm font-black text-[#F0D77A]">
                                    {p.currency} {Number(p.amount).toLocaleString()}
                                  </div>
                                  <div className="text-xs text-[#D1D5DB] mt-0.5">
                                    Method: {p.payment_method} {p.transaction_reference && `• Ref: ${p.transaction_reference}`}
                                  </div>
                                  <div className="text-[11px] text-[#9CA3AF]">
                                    Date: {new Date(p.created_at).toLocaleString()}
                                  </div>
                                </div>

                                <div className="text-right">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                                      p.payment_status === "VERIFIED"
                                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                        : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                                    }`}
                                  >
                                    {p.payment_status}
                                  </span>
                                  {p.verifier && (
                                    <div className="text-[10px] text-[#9CA3AF] mt-1">
                                      Verified by {p.verifier.email}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-8 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-2xl">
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
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-xs hover:bg-gray-100 transition cursor-pointer"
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
