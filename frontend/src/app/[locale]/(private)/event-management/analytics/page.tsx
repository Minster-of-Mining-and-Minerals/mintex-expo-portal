"use client";

import React from "react";
import {
  useGetUnifiedAnalyticsQuery,
  useGetAdminEventsQuery,
} from "@/redux/api/eventManagementApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Award,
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
    <div className="w-full min-h-screen pb-12 space-y-6">
      {/* Top Banner */}
      <div className="bg-card border-b border-border px-6 py-6 shadow-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-100 border border-input rounded-xl text-primary">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Unified Event Ecosystem Analytics
                <Badge className="bg-slate-100 text-primary border border-input">
                  {activeEvent?.edition || "2026"}
                </Badge>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Executive intelligence dashboard covering Registrations, Gate Attendance, Exhibition Space Utilization, Programs, and B2B Matchmaking.
              </p>
            </div>
          </div>

          <Button
            onClick={handleExportCsv}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs flex items-center gap-2 shadow-lg"
          >
            <Download className="w-4 h-4" />
            Export Comprehensive CSV Report
          </Button>
        </div>
      </div>

      <div className="px-6 space-y-8">
        {/* 1. REGISTRATIONS & VISITOR FUNNEL */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <UsersRound className="w-5 h-5 text-primary" />
            <h3>1. Registration Performance & Approval Funnel</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Total Registrations</span>
              <div className="text-2xl sm:text-[28px] font-bold text-slate-900 mt-1 tabular-nums">
                {analytics?.registrations?.total || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Approved</span>
              <div className="text-2xl sm:text-[28px] font-bold text-green-800 mt-1 tabular-nums">
                {analytics?.registrations?.approved || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Under Review</span>
              <div className="text-2xl sm:text-[28px] font-bold text-amber-900 mt-1 tabular-nums">
                {analytics?.registrations?.underReview || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Rejected</span>
              <div className="text-2xl sm:text-[28px] font-bold text-red-700 mt-1 tabular-nums">
                {analytics?.registrations?.rejected || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Approval Rate</span>
              <div className="text-2xl sm:text-[28px] font-bold text-primary mt-1 tabular-nums">
                {analytics?.registrations?.approvalRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 2. ATTENDANCE & GATE TURNOVER */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <QrCode className="w-5 h-5 text-primary" />
            <h3>2. Gate Attendance & Entrance Traffic</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Digital Passes Issued</span>
              <div className="text-2xl sm:text-[28px] font-bold text-slate-900 mt-1 tabular-nums">
                {analytics?.attendance?.passesIssued || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Unique Checked In</span>
              <div className="text-2xl sm:text-[28px] font-bold text-green-800 mt-1 tabular-nums">
                {analytics?.attendance?.uniqueCheckedIn || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Total Gate Scans</span>
              <div className="text-2xl sm:text-[28px] font-bold text-violet-800 mt-1 tabular-nums">
                {analytics?.attendance?.totalScans || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Check-In Rate</span>
              <div className="text-2xl sm:text-[28px] font-bold text-primary mt-1 tabular-nums">
                {analytics?.attendance?.checkInRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 3. EXHIBITION FLOOR OCCUPANCY */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
            <Building2 className="w-5 h-5 text-primary" />
            <h3>3. Exhibition Floor & Booth Space Utilization</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Total Booth Slots</span>
              <div className="text-2xl sm:text-[28px] font-bold text-slate-900 mt-1 tabular-nums">
                {analytics?.exhibition?.totalSlots || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Allocated</span>
              <div className="text-2xl sm:text-[28px] font-bold text-sky-700 mt-1 tabular-nums">
                {analytics?.exhibition?.allocatedSlots || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Available</span>
              <div className="text-2xl sm:text-[28px] font-bold text-green-800 mt-1 tabular-nums">
                {analytics?.exhibition?.availableSlots || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Reserved</span>
              <div className="text-2xl sm:text-[28px] font-bold text-amber-900 mt-1 tabular-nums">
                {analytics?.exhibition?.reservedSlots || 0}
              </div>
            </div>

            <div className="bg-card border border-border p-3 sm:p-4 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">Floor Occupancy Rate</span>
              <div className="text-2xl sm:text-[28px] font-bold text-primary mt-1 tabular-nums">
                {analytics?.exhibition?.occupancyRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 4. PROGRAMS & B2B MATCHMAKING */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Programs */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Calendar className="w-5 h-5 text-primary" />
                <h3>Daily Programs & Tracks</h3>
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
                <h3>B2B Matchmaking Pipeline</h3>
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

