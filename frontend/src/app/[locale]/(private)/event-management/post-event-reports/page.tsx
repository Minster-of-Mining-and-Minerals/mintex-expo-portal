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
    <div className="w-full min-h-screen bg-card text-slate-900 p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 text-xs text-primary font-medium mb-1">
            <FileText className="w-4 h-4" />
            <span>Executive Analytics & Archive</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Post-Event Executive Summary & Reports
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consolidated operational, turnout, exhibition, B2B matchmaking, and satisfaction metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-card border border-input hover:border-slate-400 text-slate-900 text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-ring/50 transition"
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
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-4 py-2 rounded-lg shadow-lg transition disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      {reportLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-primary" />
          Generating consolidated executive post-event report...
        </div>
      ) : !report ? (
        <div className="bg-card border border-border rounded-xl p-16 text-center text-slate-500">
          Select an event edition to generate executive report.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Executive Overview Banner */}
          <div className="bg-card border border-border rounded-xl p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-primary text-xs font-semibold border border-amber-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Audited Edition Summary</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900">{report.event?.title}</h2>
              <div className="text-sm text-slate-500 flex flex-wrap gap-4">
                <span>Edition: <strong className="text-slate-900">{report.event?.edition}</strong></span>
                <span>Venue: <strong className="text-slate-900">{report.event?.venue || "N/A"}</strong></span>
                <span>
                  Dates:{" "}
                  <strong className="text-slate-900">
                    {report.event?.startDate ? new Date(report.event.startDate).toLocaleDateString() : ""} –{" "}
                    {report.event?.endDate ? new Date(report.event.endDate).toLocaleDateString() : ""}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-6 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
              <div>
                <div className="text-xs text-slate-500">Overall Turnout Rate</div>
                <div className="text-2xl sm:text-[28px] font-bold text-primary mt-1 tabular-nums">
                  {report.metrics?.turnoutRate}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Satisfaction Score</div>
                <div className="text-2xl sm:text-[28px] font-bold text-green-800 mt-1 tabular-nums">
                  {report.metrics?.satisfactionRating || "5.0"}
                  <span className="text-xs font-normal text-slate-500"> / 5.0</span>
                </div>
              </div>
            </div>
          </div>

          {/* Key Metric Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Attendance Pillar */}
            <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-medium text-slate-500">Attendance & Gates</span>
                <Users className="w-5 h-5 text-sky-700" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Registered:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.totalRegistrations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Approved:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.approvedRegistrations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Passes Issued:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.totalPassesIssued}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Unique Checked In:</span>
                  <span className="font-semibold text-green-800">{report.metrics?.uniqueAttendeesCheckedIn}</span>
                </div>
              </div>
            </div>

            {/* Exhibition Pillar */}
            <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-medium text-slate-500">Exhibition Spaces</span>
                <Building2 className="w-5 h-5 text-primary" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Booth Slots:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.totalBooths}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Allocated Booths:</span>
                  <span className="font-semibold text-primary">{report.metrics?.allocatedBooths}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Booth Occupancy:</span>
                  <span className="font-semibold text-green-800">{report.metrics?.occupancyRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Available Slots:</span>
                  <span className="font-semibold text-slate-700">
                    {(report.metrics?.totalBooths || 0) - (report.metrics?.allocatedBooths || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* B2B Pillar */}
            <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-medium text-slate-500">B2B Matchmaking</span>
                <Briefcase className="w-5 h-5 text-green-800" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Requested:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.totalB2BMeetings}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Completed & Held:</span>
                  <span className="font-semibold text-green-800">{report.metrics?.completedB2BMeetings}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Completion Rate:</span>
                  <span className="font-semibold text-sky-800">
                    {report.metrics?.totalB2BMeetings
                      ? Math.round(
                          ((report.metrics.completedB2BMeetings || 0) / report.metrics.totalB2BMeetings) * 100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Feedback Submissions:</span>
                  <span className="font-semibold text-slate-700">{report.metrics?.feedbackSubmissions}</span>
                </div>
              </div>
            </div>

            {/* Satisfaction Score Pillar */}
            <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-medium text-slate-500">Attendee Satisfaction</span>
                <Star className="w-5 h-5 text-primary" />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Average Rating:</span>
                  <span className="font-semibold text-primary">{report.metrics?.satisfactionRating} / 5.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Gate Scans:</span>
                  <span className="font-semibold text-slate-900">{report.metrics?.totalCheckInScans}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Feedback Count:</span>
                  <span className="font-semibold text-green-800">{report.metrics?.feedbackSubmissions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Turnout Rate:</span>
                  <span className="font-semibold text-primary">{report.metrics?.turnoutRate}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
