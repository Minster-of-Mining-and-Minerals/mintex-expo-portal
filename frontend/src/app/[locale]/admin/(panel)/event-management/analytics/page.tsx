"use client";

import { KpiTile } from "@/components/common/KpiTile";
import { PageHeader } from "@/components/common/PageHeader";
import React from "react";
import {
  useGetUnifiedAnalyticsQuery,
  useGetAdminEventsQuery,
} from "@/redux/api/eventManagementApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  UsersRound,
  QrCode,
  Building2,
  Calendar,
  Briefcase,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  PieChart,
} from "lucide-react";

export default function EventAnalyticsPage() {
  const { data: eventsData } = useGetAdminEventsQuery({ page: 1, limit: 10 });
  const events = eventsData?.data || [];
  const activeEvent = events[0];
  const eventId = activeEvent?.event_id;

  const { data: analyticsData, isLoading } = useGetUnifiedAnalyticsQuery(
    eventId ? { event_id: eventId } : undefined
  );
  const analytics = analyticsData?.data;

  const handleExportCsv = () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : "";
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
    const exportUrl = `${baseUrl}/api/event-analytics/export.csv${eventId ? `?event_id=${eventId}` : ""}`;

    // Open or trigger download
    const a = document.createElement("a");
    a.href = exportUrl;
    a.setAttribute("download", "mintex-expo-analytics.csv");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Unified Event Ecosystem Analytics"
        status={<Badge variant="outline">{activeEvent?.edition || "2026"}</Badge>}
        description="Executive intelligence dashboard covering Registrations, Gate Attendance, Exhibition Space Utilization, Programs, and B2B Matchmaking."
        actions={
          <Button onClick={handleExportCsv}>
            <Download />
            Export Comprehensive CSV Report
          </Button>
        }
      />

      <div className="space-y-8">
        {/* 1. REGISTRATIONS & VISITOR FUNNEL */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <UsersRound className="w-5 h-5 text-primary" />
            <h2>1. Registration Performance & Approval Funnel</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiTile label="Total Registrations" value={analytics?.registrations?.total || 0} />

            <KpiTile label="Approved" value={analytics?.registrations?.approved || 0} tone="success" />

            <KpiTile label="Under Review" value={analytics?.registrations?.underReview || 0} tone="warning" />

            <KpiTile label="Rejected" value={analytics?.registrations?.rejected || 0} tone="danger" />

            <KpiTile label="Approval Rate" value={<>{analytics?.registrations?.approvalRate || 0}%</>} />
          </div>
        </div>

        {/* 2. ATTENDANCE & GATE TURNOVER */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <QrCode className="w-5 h-5 text-primary" />
            <h2>2. Gate Attendance & Entrance Traffic</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiTile label="Digital Passes Issued" value={analytics?.attendance?.passesIssued || 0} />

            <KpiTile label="Unique Checked In" value={analytics?.attendance?.uniqueCheckedIn || 0} tone="success" />

            <KpiTile label="Total Gate Scans" value={analytics?.attendance?.totalScans || 0} />

            <KpiTile label="Check-In Rate" value={<>{analytics?.attendance?.checkInRate || 0}%</>} />
          </div>
        </div>

        {/* 3. EXHIBITION FLOOR OCCUPANCY */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Building2 className="w-5 h-5 text-primary" />
            <h2>3. Exhibition Floor & Booth Space Utilization</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiTile label="Total Booth Slots" value={analytics?.exhibition?.totalSlots || 0} />

            <KpiTile label="Allocated" value={analytics?.exhibition?.allocatedSlots || 0} tone="info" />

            <KpiTile label="Available" value={analytics?.exhibition?.availableSlots || 0} tone="success" />

            <KpiTile label="Reserved" value={analytics?.exhibition?.reservedSlots || 0} tone="warning" />

            <KpiTile label="Floor Occupancy Rate" value={<>{analytics?.exhibition?.occupancyRate || 0}%</>} />
          </div>
        </div>

        {/* 4. PROGRAMS & B2B MATCHMAKING */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Programs */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Calendar className="w-5 h-5 text-primary" />
                <h2>Daily Programs & Tracks</h2>
              </div>
              <Badge className="bg-slate-100 text-primary">
                {analytics?.programs?.totalPrograms || 0} Sessions Total
              </Badge>
            </div>

            <div className="space-y-3 pt-2">
              {(analytics?.programs?.byCategory || []).map((cat: any) => (
                <div key={cat.categoryName} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-border">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm font-medium text-slate-900">{cat.categoryName}</span>
                  </div>
                  <span className="font-mono text-primary font-bold text-sm">
                    {cat.count} sessions
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* B2B Matchmaking */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Briefcase className="w-5 h-5 text-primary" />
                <h2>B2B Matchmaking Pipeline</h2>
              </div>
              <Badge className="bg-slate-100 text-primary">
                {analytics?.b2b?.totalRequests || 0} Requests Total
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-50 p-4 rounded-xl border border-border">
                <span className="text-xs text-slate-500 font-medium">Confirmed</span>
                <div className="text-2xl font-bold text-green-800 mt-1">
                  {analytics?.b2b?.confirmed || 0}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-border">
                <span className="text-xs text-slate-500 font-medium">Completed</span>
                <div className="text-2xl font-bold text-sky-700 mt-1">
                  {analytics?.b2b?.completed || 0}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-border">
                <span className="text-xs text-slate-500 font-medium">Pending Review</span>
                <div className="text-2xl font-bold text-amber-900 mt-1">
                  {analytics?.b2b?.pending || 0}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-border">
                <span className="text-xs text-slate-500 font-medium">Conversion Rate</span>
                <div className="text-2xl font-bold text-primary mt-1">
                  {analytics?.b2b?.acceptanceRate || 0}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

