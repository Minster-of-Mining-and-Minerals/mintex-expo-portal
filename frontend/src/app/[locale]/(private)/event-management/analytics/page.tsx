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
      <div className="bg-neutral-900 border-b border-golden-classic/20 px-6 py-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-golden-classic/10 border border-golden-classic/30 rounded-xl text-golden-classic">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                Unified Event Ecosystem Analytics
                <Badge className="bg-golden-classic/20 text-golden-classic border border-golden-classic/40">
                  {activeEvent?.edition || "2026"}
                </Badge>
              </h1>
              <p className="text-xs text-neutral-400 mt-1">
                Executive intelligence dashboard covering Registrations, Gate Attendance, Exhibition Space Utilization, Programs, and B2B Matchmaking.
              </p>
            </div>
          </div>

          <Button
            onClick={handleExportCsv}
            className="bg-golden-classic text-black hover:bg-golden-hover font-semibold text-xs flex items-center gap-2 shadow-lg"
          >
            <Download className="w-4 h-4" />
            Export Comprehensive CSV Report
          </Button>
        </div>
      </div>

      <div className="px-6 space-y-8">
        {/* 1. REGISTRATIONS & VISITOR FUNNEL */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <UsersRound className="w-5 h-5 text-golden-classic" />
            <h3>1. Registration Performance & Approval Funnel</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Total Registrations</span>
              <div className="text-3xl font-extrabold text-white mt-1">
                {analytics?.registrations?.total || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Approved</span>
              <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                {analytics?.registrations?.approved || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Under Review</span>
              <div className="text-3xl font-extrabold text-amber-400 mt-1">
                {analytics?.registrations?.underReview || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Rejected</span>
              <div className="text-3xl font-extrabold text-red-400 mt-1">
                {analytics?.registrations?.rejected || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Approval Rate</span>
              <div className="text-3xl font-extrabold text-golden-classic mt-1">
                {analytics?.registrations?.approvalRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 2. ATTENDANCE & GATE TURNOVER */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <QrCode className="w-5 h-5 text-golden-classic" />
            <h3>2. Gate Attendance & Entrance Traffic</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Digital Passes Issued</span>
              <div className="text-3xl font-extrabold text-white mt-1">
                {analytics?.attendance?.passesIssued || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Unique Checked In</span>
              <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                {analytics?.attendance?.uniqueCheckedIn || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Total Gate Scans</span>
              <div className="text-3xl font-extrabold text-purple-400 mt-1">
                {analytics?.attendance?.totalScans || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Check-In Rate</span>
              <div className="text-3xl font-extrabold text-golden-classic mt-1">
                {analytics?.attendance?.checkInRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 3. EXHIBITION FLOOR OCCUPANCY */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Building2 className="w-5 h-5 text-golden-classic" />
            <h3>3. Exhibition Floor & Booth Space Utilization</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Total Booth Slots</span>
              <div className="text-3xl font-extrabold text-white mt-1">
                {analytics?.exhibition?.totalSlots || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Allocated</span>
              <div className="text-3xl font-extrabold text-blue-400 mt-1">
                {analytics?.exhibition?.allocatedSlots || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Available</span>
              <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                {analytics?.exhibition?.availableSlots || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Reserved</span>
              <div className="text-3xl font-extrabold text-amber-400 mt-1">
                {analytics?.exhibition?.reservedSlots || 0}
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl">
              <span className="text-xs text-neutral-400 uppercase font-semibold">Floor Occupancy Rate</span>
              <div className="text-3xl font-extrabold text-golden-classic mt-1">
                {analytics?.exhibition?.occupancyRate || 0}%
              </div>
            </div>
          </div>
        </div>

        {/* 4. PROGRAMS & B2B MATCHMAKING */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Programs */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Calendar className="w-5 h-5 text-golden-classic" />
                <h3>Daily Programs & Tracks</h3>
              </div>
              <Badge className="bg-golden-classic/20 text-golden-classic">
                {analytics?.programs?.totalPrograms || 0} Sessions Total
              </Badge>
            </div>

            <div className="space-y-3 pt-2">
              {(analytics?.programs?.byCategory || []).map((cat: any) => (
                <div key={cat.categoryName} className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm font-medium text-white">{cat.categoryName}</span>
                  </div>
                  <span className="font-mono text-golden-classic font-bold text-sm">
                    {cat.count} sessions
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* B2B Matchmaking */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Briefcase className="w-5 h-5 text-golden-classic" />
                <h3>B2B Matchmaking Pipeline</h3>
              </div>
              <Badge className="bg-golden-classic/20 text-golden-classic">
                {analytics?.b2b?.totalRequests || 0} Requests Total
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                <span className="text-xs text-neutral-400 uppercase font-semibold">Confirmed</span>
                <div className="text-2xl font-bold text-emerald-400 mt-1">
                  {analytics?.b2b?.confirmed || 0}
                </div>
              </div>
              <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                <span className="text-xs text-neutral-400 uppercase font-semibold">Completed</span>
                <div className="text-2xl font-bold text-blue-400 mt-1">
                  {analytics?.b2b?.completed || 0}
                </div>
              </div>
              <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                <span className="text-xs text-neutral-400 uppercase font-semibold">Pending Review</span>
                <div className="text-2xl font-bold text-amber-400 mt-1">
                  {analytics?.b2b?.pending || 0}
                </div>
              </div>
              <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
                <span className="text-xs text-neutral-400 uppercase font-semibold">Conversion Rate</span>
                <div className="text-2xl font-bold text-golden-classic mt-1">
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

