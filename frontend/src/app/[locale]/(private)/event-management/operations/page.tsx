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
    <div className="space-y-6 text-white pb-12 w-full">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[rgba(212,175,55,0.25)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
              <Radio className="w-3.5 h-3.5 animate-pulse text-rose-400" />
              Live Operations Command Center
            </span>
            <span className="text-xs text-[#9CA3AF]">Auto-refresh: 15s</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 text-white">
            {ops?.event?.title || "Event Day Operations"}
          </h1>
          <p className="text-xs text-[#D1D5DB] mt-1">
            Real-time monitoring of gate scans, exhibition occupancy, live sessions, B2B matchmaking, and operational alerts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={effectiveEventId || ""}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[rgba(212,175,55,0.3)] bg-[#07101E] text-white text-xs font-semibold outline-none cursor-pointer focus:border-[#D4AF37]"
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
            className="border-[rgba(212,175,55,0.35)] text-white hover:bg-[rgba(212,175,55,0.15)]"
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
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                alert.severity === "CRITICAL"
                  ? "bg-rose-500/15 border-rose-500/30 text-rose-200"
                  : alert.severity === "WARNING"
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-200"
                  : "bg-blue-500/15 border-blue-500/30 text-blue-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider">{alert.title}</div>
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
        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-[#9CA3AF]">Gate Check-In Turnout</span>
            <span className="w-8 h-8 rounded-lg bg-[rgba(212,175,55,0.15)] text-[#F0D77A] flex items-center justify-center">
              <DoorOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {ops?.attendance?.uniqueAttendeesCheckedIn || 0}
            <span className="text-sm font-normal text-[#9CA3AF] ml-2">
              / {ops?.attendance?.totalPassesIssued || 0} passes
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-[#D1D5DB]">
            <span className="font-bold text-[#F0D77A]">{ops?.attendance?.attendanceRate || 0}%</span>
            <span>attendance rate</span>
            <span>•</span>
            <span>{ops?.attendance?.totalCheckOutScans || 0} check-outs</span>
          </div>
        </div>

        {/* Booth Occupancy */}
        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-[#9CA3AF]">Exhibition Floor Occupancy</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {ops?.exhibition?.occupancyRate || 0}%
            <span className="text-sm font-normal text-[#9CA3AF] ml-2">
              ({ops?.exhibition?.allocatedSlots || 0}/{ops?.exhibition?.totalSlots || 0} booths)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-[#D1D5DB]">
            <span className="text-emerald-400 font-bold">{ops?.exhibition?.availableSlots || 0} available</span>
            <span>•</span>
            <span className="text-amber-400 font-bold">{ops?.exhibition?.reservedSlots || 0} reserved</span>
          </div>
        </div>

        {/* Live & Upcoming Sessions */}
        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-[#9CA3AF]">Live Programs & Sessions</span>
            <span className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {ops?.programs?.liveNow || 0} Active
            <span className="text-sm font-normal text-[#9CA3AF] ml-2">
              ({ops?.programs?.upcoming || 0} upcoming)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-[#D1D5DB]">
            <span>{ops?.programs?.completed || 0} completed</span>
            <span>•</span>
            <span>{ops?.programs?.totalSessions || 0} total scheduled</span>
          </div>
        </div>

        {/* B2B Matchmaking */}
        <div className="bg-[#0D1829] p-5 rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-[#9CA3AF]">B2B Matchmaking Meetings</span>
            <span className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
              <UsersRound className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-white mt-2">
            {ops?.b2b?.confirmed || 0} Confirmed
            <span className="text-sm font-normal text-[#9CA3AF] ml-2">
              ({ops?.b2b?.pending || 0} pending)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-[#D1D5DB]">
            <span>{ops?.b2b?.completed || 0} completed</span>
            <span>•</span>
            <span>{ops?.b2b?.total || 0} total requests</span>
          </div>
        </div>
      </div>

      {/* Main Operational Feeds: 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: Real-Time Gate Scan Activity Feed */}
        <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-[#F0D77A]" />
                Live Entrance Scan Activity Feed
              </h3>
              <p className="text-xs text-[#9CA3AF]">Latest authenticated check-in & check-out logs</p>
            </div>
            <Badge variant="outline" className="text-[#F0D77A] border-[rgba(212,175,55,0.3)]">
              {ops?.attendance?.totalCheckInScans || 0} Total Scans
            </Badge>
          </div>

          {/* Entrance Breakdown Bar */}
          {ops?.attendance?.entranceBreakdown && ops.attendance.entranceBreakdown.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 pb-2 border-b border-[rgba(212,175,55,0.15)]">
              {ops.attendance.entranceBreakdown.map((ent, idx) => (
                <div key={idx} className="bg-[#07101E] p-2.5 rounded-xl border border-[rgba(212,175,55,0.15)] text-center">
                  <div className="text-[10px] text-[#9CA3AF] uppercase truncate">{ent.entrance}</div>
                  <div className="text-base font-bold text-white mt-0.5">{ent.count} scans</div>
                </div>
              ))}
            </div>
          )}

          {/* Scans List */}
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {(!ops?.attendance?.recentScans || ops.attendance.recentScans.length === 0) ? (
              <div className="p-8 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-xl">
                No check-in scan activity recorded yet.
              </div>
            ) : (
              ops.attendance.recentScans.map((scan) => (
                <div
                  key={scan.id}
                  className="p-3 bg-[#07101E] rounded-xl border border-[rgba(212,175,55,0.15)] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        scan.type === "CHECK_IN" ? "bg-emerald-400" : "bg-blue-400"
                      }`}
                    />
                    <div>
                      <div className="font-bold text-white">
                        {scan.attendeeName}
                        {scan.company && <span className="font-normal text-[#9CA3AF] ml-1">({scan.company})</span>}
                      </div>
                      <div className="text-[11px] text-[#9CA3AF]">
                        {scan.entrance} • <span className="text-[#F0D77A] font-semibold">{scan.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        scan.type === "CHECK_IN"
                          ? "border-emerald-500/30 text-emerald-300 bg-emerald-500/10"
                          : "border-blue-500/30 text-blue-300 bg-blue-500/10"
                      }`}
                    >
                      {scan.type}
                    </Badge>
                    <div className="text-[10px] text-[#9CA3AF] mt-0.5">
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
          <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F0D77A]" />
              Programs Running Now
            </h3>

            <div className="space-y-2">
              {(!ops?.programs?.liveSessions || ops.programs.liveSessions.length === 0) ? (
                <div className="p-6 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-xl">
                  No sessions currently running at this hour.
                </div>
              ) : (
                ops.programs.liveSessions.map((s) => (
                  <div key={s.id} className="p-3 bg-[#07101E] rounded-xl border border-[rgba(212,175,55,0.2)] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{s.title}</span>
                      <span className="text-[10px] font-semibold text-[#F0D77A] bg-[rgba(212,175,55,0.15)] px-2 py-0.5 rounded border border-[rgba(212,175,55,0.3)]">
                        {s.time}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9CA3AF] flex items-center gap-2">
                      <span>Room: {s.room || "Main Stage"}</span>
                      {s.speakers && <span>• Speakers: {s.speakers}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Booth Allocations */}
          <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#F0D77A]" />
              Recent Exhibition Booth Allocations
            </h3>

            <div className="space-y-2">
              {(!ops?.exhibition?.recentAllocations || ops.exhibition.recentAllocations.length === 0) ? (
                <div className="p-6 text-center text-xs text-[#9CA3AF] border border-dashed border-[rgba(212,175,55,0.2)] rounded-xl">
                  No recent booth allocations.
                </div>
              ) : (
                ops.exhibition.recentAllocations.map((a) => (
                  <div key={a.id} className="p-3 bg-[#07101E] rounded-xl border border-[rgba(212,175,55,0.2)] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white">{a.companyName || "Exhibitor Company"}</div>
                      <div className="text-[11px] text-[#9CA3AF]">
                        Allocated: {new Date(a.allocatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <Badge variant="outline" className="border-emerald-500/30 text-emerald-300 bg-emerald-500/10 font-mono">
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

