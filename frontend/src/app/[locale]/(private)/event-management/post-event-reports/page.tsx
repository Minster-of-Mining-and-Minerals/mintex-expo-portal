"use client";

import React, { useState } from "react";
import {
  useGetAdminEventsQuery,
  useGetExecutiveReportQuery,
  ExecutivePostEventReportData,
} from "@/redux/api/eventManagementApi";
import { EventEditionItem } from "@/redux/types/eventManagement";
import {
  FileText,
  Download,
  Users,
  Building2,
  Calendar,
  Briefcase,
  Star,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export default function PostEventExecutiveReportsPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  const { data: eventsData, isLoading: eventsLoading } = useGetAdminEventsQuery({ limit: 50 });
  const events: EventEditionItem[] = eventsData?.data || [];

  React.useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(String(events[0].event_id));
    }
  }, [events, selectedEventId]);

  const {
    data: reportData,
    isLoading: reportLoading,
  } = useGetExecutiveReportQuery(
    { event_id: selectedEventId },
    { skip: !selectedEventId }
  );

  const report = reportData?.data;

  const handleDownloadCsv = () => {
    if (!selectedEventId) return;
    const downloadUrl = `/api/event-feedback/post-event-reports/csv?event_id=${selectedEventId}`;
    window.open(downloadUrl, "_blank");
  };

  return (
    <div className="w-full min-h-screen bg-[#07101E] text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#D4AF37] font-semibold mb-1">
            <FileText className="w-4 h-4" />
            <span>Executive Analytics & Archive</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Post-Event Executive Summary & Reports
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Consolidated operational, turnout, exhibition, B2B matchmaking, and satisfaction metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#0B1527] border border-slate-700 hover:border-[#D4AF37] text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37] transition"
          >
            {eventsLoading ? (
              <option>Loading events...</option>
            ) : (
              events.map((ev: EventEditionItem) => (
                <option key={ev.event_id} value={ev.event_id}>
                  {ev.title} ({ev.edition || "Current"})
                </option>
              ))
            )}
          </select>

          <button
            onClick={handleDownloadCsv}
            disabled={!selectedEventId || reportLoading}
            className="flex items-center gap-2 bg-[#D4AF37] hover:bg-[#C5A028] text-black font-semibold text-sm px-4 py-2 rounded-lg shadow-lg shadow-[#D4AF37]/20 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      {reportLoading ? (
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-16 text-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#D4AF37]" />
          Generating consolidated executive post-event report...
        </div>
      ) : !report ? (
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-16 text-center text-slate-400">
          Select an event edition to generate executive report.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive Overview Banner */}
          <div className="bg-gradient-to-r from-[#0D1829] via-[#0f2038] to-[#0D1829] border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] text-xs font-semibold border border-[#D4AF37]/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Audited Edition Summary</span>
              </div>
              <h2 className="text-2xl font-bold text-white">{report.event?.title}</h2>
              <div className="text-sm text-slate-400 flex flex-wrap gap-4">
                <span>Edition: <strong className="text-white">{report.event?.edition}</strong></span>
                <span>Venue: <strong className="text-white">{report.event?.venue || "N/A"}</strong></span>
                <span>
                  Dates:{" "}
                  <strong className="text-white">
                    {report.event?.startDate ? new Date(report.event.startDate).toLocaleDateString() : ""} –{" "}
                    {report.event?.endDate ? new Date(report.event.endDate).toLocaleDateString() : ""}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-6 border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-6">
              <div>
                <div className="text-xs text-slate-400">Overall Turnout Rate</div>
                <div className="text-3xl font-extrabold text-[#D4AF37] mt-1">
                  {report.metrics?.turnoutRate}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Satisfaction Score</div>
                <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                  {report.metrics?.satisfactionRating || "5.0"}
                  <span className="text-xs font-normal text-slate-400"> / 5.0</span>
                </div>
              </div>
            </div>
          </div>

          {/* Key Metric Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Attendance Pillar */}
            <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendance & Gates</span>
                <Users className="w-5 h-5 text-blue-400" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Registered:</span>
                  <span className="font-semibold text-white">{report.metrics?.totalRegistrations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Approved:</span>
                  <span className="font-semibold text-white">{report.metrics?.approvedRegistrations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Passes Issued:</span>
                  <span className="font-semibold text-white">{report.metrics?.totalPassesIssued}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Unique Checked In:</span>
                  <span className="font-semibold text-emerald-400">{report.metrics?.uniqueAttendeesCheckedIn}</span>
                </div>
              </div>
            </div>

            {/* Exhibition Pillar */}
            <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Exhibition Spaces</span>
                <Building2 className="w-5 h-5 text-[#D4AF37]" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Booth Slots:</span>
                  <span className="font-semibold text-white">{report.metrics?.totalBooths}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Allocated Booths:</span>
                  <span className="font-semibold text-[#D4AF37]">{report.metrics?.allocatedBooths}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Booth Occupancy:</span>
                  <span className="font-semibold text-emerald-400">{report.metrics?.occupancyRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Available Slots:</span>
                  <span className="font-semibold text-slate-200">
                    {(report.metrics?.totalBooths || 0) - (report.metrics?.allocatedBooths || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* B2B Pillar */}
            <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">B2B Matchmaking</span>
                <Briefcase className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Requested:</span>
                  <span className="font-semibold text-white">{report.metrics?.totalB2BMeetings}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Completed & Held:</span>
                  <span className="font-semibold text-emerald-400">{report.metrics?.completedB2BMeetings}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Completion Rate:</span>
                  <span className="font-semibold text-cyan-400">
                    {report.metrics?.totalB2BMeetings
                      ? Math.round(
                          ((report.metrics.completedB2BMeetings || 0) / report.metrics.totalB2BMeetings) * 100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Feedback Submissions:</span>
                  <span className="font-semibold text-slate-200">{report.metrics?.feedbackSubmissions}</span>
                </div>
              </div>
            </div>

            {/* Satisfaction Score Pillar */}
            <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendee Satisfaction</span>
                <Star className="w-5 h-5 text-[#D4AF37]" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Average Rating:</span>
                  <span className="font-semibold text-[#D4AF37]">{report.metrics?.satisfactionRating} / 5.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Gate Scans:</span>
                  <span className="font-semibold text-white">{report.metrics?.totalCheckInScans}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Feedback Count:</span>
                  <span className="font-semibold text-emerald-400">{report.metrics?.feedbackSubmissions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Turnout Rate:</span>
                  <span className="font-semibold text-[#D4AF37]">{report.metrics?.turnoutRate}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
