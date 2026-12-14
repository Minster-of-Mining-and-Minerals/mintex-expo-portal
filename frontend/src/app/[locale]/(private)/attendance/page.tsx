"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import { AdminDialog } from "@/components/common/AdminDialog";
import React, { useState } from "react";
import {
  useListEventPassesQuery,
  useListCheckInLogsQuery,
  useGetAttendanceStatsQuery,
  useScanCheckInMutation,
  useIssuePassMutation,
  useGetAdminEventsQuery,
} from "@/redux/api/eventManagementApi";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { QRCodeSVG } from "qrcode.react";
import {
  UsersRound,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  LogIn,
  Search,
  Printer,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  MapPin,
  Calendar,
  Sparkles,
} from "lucide-react";

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState<"scan" | "passes" | "analytics" | "logs">("scan");

  // Selected event
  const { data: eventsData } = useGetAdminEventsQuery({ page: 1, limit: 10 });
  const events = eventsData?.data || [];
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  const activeEvent = events.find((e) => e.event_id === selectedEventId) || events[0];
  const eventId = activeEvent?.event_id;

  // Check-in Scanner State
  const [scanInput, setScanInput] = useState("");
  const [entranceName, setEntranceName] = useState("Main Concourse Gate");
  const [checkInType, setCheckInType] = useState<"CHECK_IN" | "CHECK_OUT">("CHECK_IN");
  const [scanResult, setScanResult] = useState<{
    status: "idle" | "success" | "duplicate" | "error";
    message: string;
    data?: any;
  }>({ status: "idle", message: "" });

  const [scanCheckIn, { isLoading: isScanning }] = useScanCheckInMutation();

  // Queries
  const { data: statsData, refetch: refetchStats } = useGetAttendanceStatsQuery(
    eventId ? { event_id: eventId } : undefined
  );
  const stats = statsData?.data;

  const [searchPassQuery, setSearchPassQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const { data: passesData, refetch: refetchPasses } = useListEventPassesQuery({
    event_id: eventId,
    search: searchPassQuery,
    category: categoryFilter || undefined,
    page: 1,
    limit: 50,
  });
  const passes = passesData?.data || [];

  const { data: logsData } = useListCheckInLogsQuery({
    event_id: eventId,
    page: 1,
    limit: 50,
  });
  const logs = logsData?.data || [];

  // Pass Preview Modal
  const [selectedPass, setSelectedPass] = useState<any | null>(null);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;

    try {
      const payload: any = {
        entrance_name: entranceName,
        check_in_type: checkInType,
        scan_method: scanInput.startsWith("MNTX-") ? "QR" : "MANUAL",
      };

      if (scanInput.startsWith("MNTX-")) {
        payload.qr_token = scanInput.trim();
      } else if (scanInput.startsWith("PASS-")) {
        payload.badge_reference = scanInput.trim();
      } else {
        payload.registration_reference = scanInput.trim();
      }

      const res = await scanCheckIn(payload).unwrap();

      if (res.duplicate_warning) {
        setScanResult({
          status: "duplicate",
          message: res.message,
          data: res.data?.pass,
        });
      } else {
        setScanResult({
          status: "success",
          message: res.message,
          data: res.data?.pass,
        });
      }

      setScanInput("");
      refetchStats();
      refetchPasses();
    } catch (err: any) {
      setScanResult({
        status: "error",
        message: err.data?.message || "Invalid or unrecognized pass code.",
      });
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "VIP":
        return "bg-amber-100 text-amber-900 border-amber-200";
      case "SPONSOR":
        return "bg-violet-100 text-violet-800 border-violet-200";
      case "EXHIBITOR":
        return "bg-sky-100 text-sky-800 border-sky-200";
      case "SPEAKER":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-slate-500/20 text-slate-600 border-slate-500/40";
    }
  };

  const passColumns = [
    {
      header: "Badge Reference",
      accessorKey: "badge_reference",
      cell: ({ row }: any) => (
        <span className="font-mono text-primary font-semibold text-xs">
          {row.original.badge_reference}
        </span>
      ),
    },
    {
      header: "Attendee / Company",
      accessorKey: "registration.applicant_name",
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-slate-900">
            {row.original.registration?.applicant_name || "Guest Attendee"}
          </div>
          {row.original.registration?.applicant_company && (
            <div className="text-xs text-slate-500">
              {row.original.registration?.applicant_company}
            </div>
          )}
          <div className="text-xs text-slate-500">
            {row.original.registration?.applicant_email}
          </div>
        </div>
      ),
    },
    {
      header: "Category",
      accessorKey: "participant_category",
      cell: ({ row }: any) => (
        <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getCategoryColor(row.original.participant_category)}`}>
          {row.original.participant_category}
        </span>
      ),
    },
    {
      header: "Access Level",
      accessorKey: "access_level",
      cell: ({ row }: any) => (
        <Badge variant="outline" className="text-xs">
          {row.original.access_level}
        </Badge>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }: any) => (
        <Badge
          className={
            row.original.status === "ACTIVE"
              ? "bg-green-100 text-green-800 border border-green-200"
              : "bg-red-100 text-red-700 border border-red-200"
          }
        >
          {row.original.status}
        </Badge>
      ),
    },
    {
      header: "Actions",
      id: "actions",
      cell: ({ row }: any) => (
        <Button
          size="sm"
          variant="outline"
          className="border-input text-primary hover:bg-slate-50 h-7 text-xs"
          onClick={() => setSelectedPass(row.original)}
        >
          <QrCode className="w-3.5 h-3.5 mr-1" />
          View Digital Pass
        </Button>
      ),
    },
  ];

  const logColumns = [
    {
      header: "Timestamp",
      accessorKey: "check_in_time",
      cell: ({ row }: any) => (
        <span className="text-xs font-mono text-slate-600">
          {new Date(row.original.check_in_time).toLocaleString()}
        </span>
      ),
    },
    {
      header: "Entrance / Gate",
      accessorKey: "entrance_name",
      cell: ({ row }: any) => (
        <div className="flex items-center gap-1.5 font-medium text-xs text-slate-900">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          {row.original.entrance_name}
        </div>
      ),
    },
    {
      header: "Action",
      accessorKey: "check_in_type",
      cell: ({ row }: any) => (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
            row.original.check_in_type === "CHECK_IN"
              ? "bg-green-100 text-green-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          {row.original.check_in_type === "CHECK_IN" ? <LogIn className="w-3 h-3" /> : <LogOut className="w-3 h-3" />}
          {row.original.check_in_type}
        </span>
      ),
    },
    {
      header: "Scan Method",
      accessorKey: "scan_method",
      cell: ({ row }: any) => (
        <Badge variant="outline" className="text-xs">
          {row.original.scan_method}
        </Badge>
      ),
    },
    {
      header: "Attendee",
      id: "attendee",
      cell: ({ row }: any) => (
        <span className="text-xs font-medium text-slate-900">
          {row.original.pass?.registration?.applicant_name ||
            row.original.pass?.badge_reference ||
            "Authorized Attendee"}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Attendee Check-In & Gate Management"
        status={<Badge variant="outline">{activeEvent?.edition || "2026"}</Badge>}
        description="Scan attendee QR tokens, issue digital event badges, and audit gate entrance traffic in real time."
      />

      <div className="flex max-w-full items-center gap-1 overflow-x-auto bg-card p-1 rounded-lg border border-input">
        <button
          type="button"
          aria-pressed={activeTab === "scan"}
          onClick={() => setActiveTab("scan")}
          className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            activeTab === "scan"
              ? "bg-primary text-primary-foreground font-semibold shadow"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <QrCode className="w-3.5 h-3.5 inline mr-1" />
          Live Gate Scanner
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "passes"}
          onClick={() => setActiveTab("passes")}
          className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            activeTab === "passes"
              ? "bg-primary text-primary-foreground font-semibold shadow"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UsersRound className="w-3.5 h-3.5 inline mr-1" />
          Digital Badges ({passes.length})
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "analytics"}
          onClick={() => setActiveTab("analytics")}
          className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            activeTab === "analytics"
              ? "bg-primary text-primary-foreground font-semibold shadow"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 inline mr-1" />
          Gate Traffic & Stats
        </button>
        <button
          type="button"
          aria-pressed={activeTab === "logs"}
          onClick={() => setActiveTab("logs")}
          className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            activeTab === "logs"
              ? "bg-primary text-primary-foreground font-semibold shadow"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Calendar className="w-3.5 h-3.5 inline mr-1" />
          Audit Logs ({logs.length})
        </button>
      </div>

      <div className="space-y-4">
        {/* TAB 1: LIVE SCANNER */}
        {activeTab === "scan" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Scanning Terminal */}
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3 sm:p-4 space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-sm font-semibold text-slate-900">Live Gate Scanning Terminal</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Mode:</span>
                  <div className="inline-flex rounded-lg border border-input bg-card p-0.5">
                    <button
                      onClick={() => setCheckInType("CHECK_IN")}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                        checkInType === "CHECK_IN" ? "bg-emerald-500 text-slate-900 font-bold" : "text-slate-500"
                      }`}
                    >
                      Check-In
                    </button>
                    <button
                      onClick={() => setCheckInType("CHECK_OUT")}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                        checkInType === "CHECK_OUT" ? "bg-amber-500 text-slate-900 font-bold" : "text-slate-500"
                      }`}
                    >
                      Check-Out
                    </button>
                  </div>
                </div>
              </div>

              {/* Entrance Gate Selector */}
              <div>
                <label htmlFor="f-assigned-gate-entrance-station" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Assigned Gate / Entrance Station
                </label>
                <NativeSelect id="f-assigned-gate-entrance-station"
                  value={entranceName}
                  onChange={(e) => setEntranceName(e.target.value)}
        className="w-full"
                >
                  <option value="Main Concourse Gate">Gate 1 - Main Concourse Gate</option>
                  <option value="VIP & Protocol Entrance">Gate 2 - VIP & Protocol Entrance</option>
                  <option value="Hall A Exhibition Gate">Gate 3 - Hall A Exhibition Gate</option>
                  <option value="B2B Pavilion Entrance">Gate 4 - B2B Pavilion Entrance</option>
                  <option value="Speaker Stage Concourse">Gate 5 - Speaker Stage Concourse</option>
                </NativeSelect>
              </div>

              {/* Scan / Reference Lookup Input */}
              <form onSubmit={handleScanSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Scan Attendee QR Token or Enter Reference Number
                  </label>
                  <div className="relative">
                    <Input
                      autoFocus
                      aria-label="Scan attendee QR token or enter reference number"
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      placeholder="e.g. MNTX-9FA7E... or PASS-2026-104928 or REG reference..."
                      className="bg-slate-50 border-input text-primary placeholder:text-neutral-600 font-mono text-sm pl-10 pr-24 h-12"
                    />
                    <QrCode className="w-5 h-5 text-slate-500 absolute left-3 top-3.5" />
                    <Button
                      type="submit"
                      disabled={isScanning || !scanInput.trim()}
                      className="absolute right-1.5 top-1.5 h-9 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs px-4"
                    >
                      {isScanning ? "Processing..." : "Process Scan"}
                    </Button>
                  </div>
                  <p className="text-xs text-neutral-500 mt-1.5">
                    Laser barcode/QR scanners emulate keyboard input. Focus this field and scan attendee pass directly.
                  </p>
                </div>
              </form>

              {/* Scan Feedback Alert */}
              {scanResult.status !== "idle" && (
                <div
                  className={`p-4 rounded-xl border transition-all ${
                    scanResult.status === "success"
                      ? "bg-green-50 border-green-200 text-green-800"
                      : scanResult.status === "duplicate"
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {scanResult.status === "success" && (
                      <CheckCircle2 className="w-5 h-5 text-green-800 mt-0.5 shrink-0" />
                    )}
                    {scanResult.status === "duplicate" && (
                      <AlertTriangle className="w-5 h-5 text-amber-900 mt-0.5 shrink-0" />
                    )}
                    {scanResult.status === "error" && (
                      <ShieldAlert className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1">
                      <div className="font-semibold text-sm">{scanResult.message}</div>
                      {scanResult.data && (
                        <div className="mt-2 text-xs text-slate-600 space-y-1">
                          <div>
                            <strong className="text-slate-900">Attendee:</strong>{" "}
                            {scanResult.data.registration?.applicant_name || "Guest"}
                          </div>
                          <div>
                            <strong className="text-slate-900">Badge Ref:</strong>{" "}
                            {scanResult.data.badge_reference}
                          </div>
                          <div>
                            <strong className="text-slate-900">Category:</strong>{" "}
                            <span className="font-semibold text-primary">
                              {scanResult.data.participant_category}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Mini KPIs */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Real-Time Attendance Overview
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-4 rounded-xl border border-border">
                    <span className="text-xs text-slate-500 uppercase font-medium">Checked In</span>
                    <div className="text-2xl font-bold text-green-800 mt-1">
                      {stats?.uniqueAttendeesCheckedIn || 0}
                    </div>
                    <span className="text-xs text-neutral-500">Unique attendees</span>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-border">
                    <span className="text-xs text-slate-500 uppercase font-medium">Check-In Rate</span>
                    <div className="text-2xl font-bold text-primary mt-1">
                      {stats?.checkInRate || 0}%
                    </div>
                    <span className="text-xs text-neutral-500">Of approved passes</span>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-border">
                    <span className="text-xs text-slate-500 uppercase font-medium">Passes Issued</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {stats?.totalPassesIssued || 0}
                    </div>
                    <span className="text-xs text-neutral-500">Digital badges</span>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-border">
                    <span className="text-xs text-slate-500 uppercase font-medium">Total Scans</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {stats?.totalCheckInScans || 0}
                    </div>
                    <span className="text-xs text-neutral-500">Across all gates</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <span className="text-xs font-semibold text-slate-600 block mb-2">Gate Traffic Distribution</span>
                  <div className="space-y-1.5">
                    {(stats?.byEntrance || []).map((ent: any) => (
                      <div key={ent.entrance} className="flex items-center justify-between text-xs py-1 px-2.5 rounded bg-slate-50 border border-border">
                        <span className="text-slate-600">{ent.entrance}</span>
                        <span className="font-mono text-primary font-bold">{ent.count} scans</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DIGITAL PASSES DIRECTORY */}
        {activeTab === "passes" && (
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4 text-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Issued Digital Event Passes
                </h3>
                <p className="text-xs text-slate-500">
                  Manage digital badges with unique encrypted QR codes for all approved visitors, exhibitors, and sponsors.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Input
                    placeholder="Search attendee or ref..."
                    value={searchPassQuery}
                    onChange={(e) => setSearchPassQuery(e.target.value)}
                    className="text-xs h-9 pl-8"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                </div>
                <NativeSelect aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">All Categories</option>
                  <option value="VISITOR">Visitor</option>
                  <option value="EXHIBITOR">Exhibitor</option>
                  <option value="SPEAKER">Speaker</option>
                  <option value="SPONSOR">Sponsor</option>
                  <option value="VIP">VIP</option>
                </NativeSelect>
              </div>
            </div>

            <DataTable
              columns={passColumns}
              data={passes}
              totalPageCount={1}
              handlePagination={() => {}}
              tablePageSize={50}
              currentIndex={0}
            />
          </div>
        )}

        {/* TAB 3: ATTENDANCE ANALYTICS */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Total Approved Attendees" value={stats?.totalApprovedRegistrations || 0} />
              <KpiTile label="Unique Checked In" value={stats?.uniqueAttendeesCheckedIn || 0} tone="success" />
              <KpiTile label="Remaining Expected" value={stats?.remainingAttendees || 0} tone="warning" />
              <KpiTile label="Overall Gate Turnover Rate" value={<>{stats?.checkInRate || 0}%</>} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">Attendance Breakdown by Participant Category</h4>
                <div className="space-y-3">
                  {(stats?.byCategory || []).map((cat: any) => {
                    const total = stats?.totalPassesIssued || 1;
                    const pct = Math.round((cat.count / total) * 100);
                    return (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-600">{cat.category}</span>
                          <span className="font-mono text-primary font-bold">{cat.count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-card overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">Gate Traffic Volume by Entrance</h4>
                <div className="space-y-3">
                  {(stats?.byEntrance || []).map((ent: any) => (
                    <div key={ent.entrance} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-border">
                      <div className="flex items-center gap-2.5">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="text-sm font-medium text-slate-900">{ent.entrance}</span>
                      </div>
                      <Badge className="bg-slate-100 text-primary font-mono">
                        {ent.count} scans
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT LOGS */}
        {activeTab === "logs" && (
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4 text-slate-900">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Live Gate Check-in & Check-out Audit Logs
              </h3>
              <p className="text-xs text-slate-500">
                Detailed chronological log of gate scans, verification timestamps, and gate entrance positions.
              </p>
            </div>

            <DataTable
              columns={logColumns}
              data={logs}
              totalPageCount={1}
              handlePagination={() => {}}
              tablePageSize={50}
              currentIndex={0}
            />
          </div>
        )}
      </div>

      {/* DIGITAL PASS PREVIEW MODAL */}
      {selectedPass && (
        <AdminDialog
          size="sm"
          title="Digital badge"
          description={selectedPass.badge_reference}
          onClose={() => setSelectedPass(null)}
          bodyClassName="p-0 sm:p-0"
        >
            {/* Top Badge Header */}
            <div className="p-6 text-center border-b border-border relative bg-slate-50">
              <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold border mb-2 ${getCategoryColor(selectedPass.participant_category)}`}>
                {selectedPass.participant_category} PASS
              </span>
              <h3 className="text-lg font-bold tracking-tight text-primary tabular-nums">
                {selectedPass.event?.title || "MINTEX EXPO 2026"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedPass.event?.venue || "Millennium Hall, Addis Ababa"}
              </p>
            </div>

            {/* QR Code Centerpiece */}
            <div className="p-6 flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-white rounded-xl shadow-inner inline-block">
                <QRCodeSVG
                  value={selectedPass.qr_token}
                  size={180}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div>
                <h4 className="text-xl font-bold text-slate-900">
                  {selectedPass.registration?.applicant_name || "Authorized Attendee"}
                </h4>
                {selectedPass.registration?.applicant_company && (
                  <p className="text-xs font-semibold text-primary mt-0.5">
                    {selectedPass.registration.applicant_company}
                  </p>
                )}
                <p className="text-xs text-slate-500 font-mono mt-2">
                  {selectedPass.badge_reference}
                </p>
              </div>

              <div className="w-full bg-slate-50 p-3 rounded-xl border border-border text-left text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Access:</span>
                  <span className="font-semibold text-slate-900">{selectedPass.access_level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Dates:</span>
                  <span className="text-slate-600">
                    {selectedPass.event?.start_date} – {selectedPass.event?.end_date}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-card px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
              <Button variant="outline" onClick={() => setSelectedPass(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer />
                Print Badge
              </Button>
            </div>
        </AdminDialog>
      )}
    </div>
  );
}
