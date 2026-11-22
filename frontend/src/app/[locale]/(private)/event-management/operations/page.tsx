"use strict";
"use client";

import React, { useState } from "react";
import {
  useGetAdminEventsQuery,
  useGetOperationsOverviewQuery,
} from "@/redux/api/eventManagementApi";
import {
  LayoutDashboard,
  Calendar,
  UsersRound,
  Building2,
  ListChecks,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  RefreshCw,
  ShieldAlert,
  Radio,
  DoorOpen,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function EventOperationsPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  const { data: eventsData } = useGetAdminEventsQuery({});
  const events = eventsData?.data || [];

  const effectiveEventId = selectedEventId || (events.length > 0 ? events[0].event_id : undefined);

  const {
    data: opsData,
    isLoading,
    refetch,
    isFetching,
  } = useGetOperationsOverviewQuery(effectiveEventId ? { event_id: effectiveEventId } : undefined, {
    pollingInterval: 15000, // auto-refresh every 15s for live command center
  });

  const ops = opsData?.data;

  return (
    <div className="space-y-4 text-slate-900 pb-12 w-full">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
              <Radio className="w-3.5 h-3.5 animate-pulse text-red-700" />
              Live Operations Command Center
            </span>
            <span className="text-xs text-slate-500">Auto-refresh: 15s</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-1 text-slate-900">
            {ops?.event?.title || "Event Day Operations"}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Real-time monitoring of gate scans, exhibition occupancy, live sessions, B2B matchmaking, and operational alerts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={effectiveEventId || ""}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-border bg-card text-slate-900 text-xs font-semibold outline-none cursor-pointer focus:border-ring"
          >
            {events.map((ev) => (
              <option key={ev.event_id} value={ev.event_id}>
                {ev.title} ({ev.edition})
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="border-border text-slate-900 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Operational Alerts Banner */}
      {ops?.alerts && ops.alerts.length > 0 && (
        <div className="space-y-2">
          {ops.alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                alert.severity === "CRITICAL"
                  ? "bg-red-100 border-red-200 text-red-700"
                  : alert.severity === "WARNING"
                  ? "bg-amber-100 border-amber-200 text-amber-900"
                  : "bg-sky-100 border-sky-200 text-sky-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-xs font-medium">{alert.title}</div>
                  <div className="text-xs opacity-90">{alert.message}</div>
                </div>
              </div>
              <Badge variant="outline" className="border-current text-xs">
                {alert.severity}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {/* High-Level Operations KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance Checked In */}
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Gate Check-In Turnout</span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-primary flex items-center justify-center">
              <DoorOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {ops?.attendance?.uniqueAttendeesCheckedIn || 0}
            <span className="text-sm font-normal text-slate-500 ml-2">
              / {ops?.attendance?.totalPassesIssued || 0} passes
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-600">
            <span className="font-bold text-primary">{ops?.attendance?.attendanceRate || 0}%</span>
            <span>attendance rate</span>
            <span>•</span>
            <span>{ops?.attendance?.totalCheckOutScans || 0} check-outs</span>
          </div>
        </div>

        {/* Booth Occupancy */}
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Exhibition Floor Occupancy</span>
            <span className="w-8 h-8 rounded-lg bg-green-100 text-green-800 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {ops?.exhibition?.occupancyRate || 0}%
            <span className="text-sm font-normal text-slate-500 ml-2">
              ({ops?.exhibition?.allocatedSlots || 0}/{ops?.exhibition?.totalSlots || 0} booths)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-600">
            <span className="text-green-800 font-bold">{ops?.exhibition?.availableSlots || 0} available</span>
            <span>•</span>
            <span className="text-amber-900 font-bold">{ops?.exhibition?.reservedSlots || 0} reserved</span>
          </div>
        </div>

        {/* Live & Upcoming Sessions */}
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Live Programs & Sessions</span>
            <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {ops?.programs?.liveNow || 0} Active
            <span className="text-sm font-normal text-slate-500 ml-2">
              ({ops?.programs?.upcoming || 0} upcoming)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-600">
            <span>{ops?.programs?.completed || 0} completed</span>
            <span>•</span>
            <span>{ops?.programs?.totalSessions || 0} total scheduled</span>
          </div>
        </div>

        {/* B2B Matchmaking */}
        <div className="bg-card p-3 sm:p-4 rounded-xl border border-border relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">B2B Matchmaking Meetings</span>
            <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-800 flex items-center justify-center">
              <UsersRound className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {ops?.b2b?.confirmed || 0} Confirmed
            <span className="text-sm font-normal text-slate-500 ml-2">
              ({ops?.b2b?.pending || 0} pending)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-slate-600">
            <span>{ops?.b2b?.completed || 0} completed</span>
            <span>•</span>
            <span>{ops?.b2b?.total || 0} total requests</span>
          </div>
        </div>
      </div>

      {/* Main Operational Feeds: 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: Real-Time Gate Scan Activity Feed */}
        <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-primary" />
                Live Entrance Scan Activity Feed
              </h3>
              <p className="text-xs text-slate-500">Latest authenticated check-in & check-out logs</p>
            </div>
            <Badge variant="outline" className="text-primary border-border">
              {ops?.attendance?.totalCheckInScans || 0} Total Scans
            </Badge>
          </div>

          {/* Entrance Breakdown Bar */}
          {ops?.attendance?.entranceBreakdown && ops.attendance.entranceBreakdown.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 pb-2 border-b border-border">
              {ops.attendance.entranceBreakdown.map((ent, idx) => (
                <div key={idx} className="bg-card p-2.5 rounded-xl border border-border text-center">
                  <div className="text-[10px] text-slate-500 uppercase truncate">{ent.entrance}</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{ent.count} scans</div>
                </div>
              ))}
            </div>
          )}

          {/* Scans List */}
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {(!ops?.attendance?.recentScans || ops.attendance.recentScans.length === 0) ? (
              <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                No check-in scan activity recorded yet.
              </div>
            ) : (
              ops.attendance.recentScans.map((scan) => (
                <div
                  key={scan.id}
                  className="p-3 bg-card rounded-xl border border-border flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        scan.type === "CHECK_IN" ? "bg-emerald-400" : "bg-blue-400"
                      }`}
                    />
                    <div>
                      <div className="font-bold text-slate-900">
                        {scan.attendeeName}
                        {scan.company && <span className="font-normal text-slate-500 ml-1">({scan.company})</span>}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {scan.entrance} • <span className="text-primary font-semibold">{scan.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        scan.type === "CHECK_IN"
                          ? "border-green-200 text-green-800 bg-green-100"
                          : "border-sky-200 text-sky-800 bg-sky-100"
                      }`}
                    >
                      {scan.type}
                    </Badge>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {new Date(scan.time).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Sessions & Exhibition Activity */}
        <div className="space-y-6">
          {/* Active Sessions Feed */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Programs Running Now
            </h3>

            <div className="space-y-2">
              {(!ops?.programs?.liveSessions || ops.programs.liveSessions.length === 0) ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                  No sessions currently running at this hour.
                </div>
              ) : (
                ops.programs.liveSessions.map((s) => (
                  <div key={s.id} className="p-3 bg-card rounded-xl border border-border space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{s.title}</span>
                      <span className="text-[10px] font-semibold text-primary bg-slate-100 px-2 py-0.5 rounded border border-border">
                        {s.time}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Room: {s.room || "Main Stage"}</span>
                      {s.speakers && <span>• Speakers: {s.speakers}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Booth Allocations */}
          <div className="bg-card border border-border rounded-xl p-3 sm:p-4 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" />
              Recent Exhibition Booth Allocations
            </h3>

            <div className="space-y-2">
              {(!ops?.exhibition?.recentAllocations || ops.exhibition.recentAllocations.length === 0) ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-border rounded-xl">
                  No recent booth allocations.
                </div>
              ) : (
                ops.exhibition.recentAllocations.map((a) => (
                  <div key={a.id} className="p-3 bg-card rounded-xl border border-border flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{a.companyName || "Exhibitor Company"}</div>
                      <div className="text-[11px] text-slate-500">
                        Allocated: {new Date(a.allocatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <Badge variant="outline" className="border-green-200 text-green-800 bg-green-100 font-mono">
                      Booth: {a.slotCode || "ASSIGNED"}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

