"use strict";
"use client";

import React, { useState, useEffect } from "react";
import PublicHeader from "@/components/layout/public-header";
import {
  useGetPublicEventOverviewQuery,
  useGetPublicDailyScheduleQuery,
  useGetPublicSpeakersQuery,
  useGetPublicExhibitorsQuery,
} from "@/redux/api/eventManagementApi";
import type { EventProgramItem, SpeakerItem, CompanyExhibitionProfileItem } from "@/redux/types/eventManagement";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Calendar,
  Clock,
  MapPin,
  Mic,
  Building2,
  Package,
  Sparkles,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle,
  ExternalLink,
  Users,
  Download,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function PublicEventPage() {
  const { data: overviewResp, isLoading: isOverviewLoading } = useGetPublicEventOverviewQuery();
  const overview = overviewResp?.data;
  const event = overview?.event;
  const days = overview?.days || [];

  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Auto-select Day 1
  useEffect(() => {
    if (days.length > 0 && !selectedDayId) {
      setSelectedDayId(days[0].id);
    }
  }, [days, selectedDayId]);

  // Daily Schedule
  const { data: scheduleResp, isLoading: isScheduleLoading } = useGetPublicDailyScheduleQuery(
    {
      event_id: event?.event_id,
      event_day_id: selectedDayId || undefined,
      category_slug: selectedCategory !== "all" ? selectedCategory : undefined,
    },
    { skip: !event?.event_id }
  );
  const programs = scheduleResp?.data?.programs || [];
  const categories = scheduleResp?.data?.categories || [];

  // Speakers & Exhibitors
  const { data: speakersResp } = useGetPublicSpeakersQuery();
  const speakers = speakersResp?.data || [];

  const { data: exhibitorsResp } = useGetPublicExhibitorsQuery({ event_id: event?.event_id }, { skip: !event?.event_id });
  const exhibitors = exhibitorsResp?.data || [];

  // Modals
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerItem | null>(null);
  const [selectedExhibitor, setSelectedExhibitor] = useState<CompanyExhibitionProfileItem | null>(null);

  // Visitor Personal Agenda (stored in localStorage)
  const [myAgenda, setMyAgenda] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mintex_visitor_agenda");
      if (saved) setMyAgenda(JSON.parse(saved));
    } catch (e) {}
  }, []);

  const toggleAgendaItem = (progId: string, title: string) => {
    let updated: string[];
    if (myAgenda.includes(progId)) {
      updated = myAgenda.filter((id) => id !== progId);
      toast.info(`Removed "${title}" from your personal agenda`);
    } else {
      updated = [...myAgenda, progId];
      toast.success(`Saved "${title}" to your personal agenda!`);
    }
    setMyAgenda(updated);
    try {
      localStorage.setItem("mintex_visitor_agenda", JSON.stringify(updated));
    } catch (e) {}
  };

  // Live Countdown State
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    state: "UPCOMING", // UPCOMING, LIVE, COMPLETED
  });

  useEffect(() => {
    if (!overview?.countdown?.target_datetime) return;

    const target = new Date(overview.countdown.target_datetime).getTime();
    const end = overview.countdown.end_datetime
      ? new Date(overview.countdown.end_datetime).getTime()
      : target + 6 * 86400000;

    const interval = setInterval(() => {
      const now = new Date().getTime();

      if (now < target) {
        // Event Upcoming
        const diff = target - now;
        setCountdown({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((diff % (1000 * 60)) / 1000),
          state: "UPCOMING",
        });
      } else if (now >= target && now < end) {
        // Event is Live / Ongoing
        setCountdown({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          state: "LIVE",
        });
      } else {
        // Event Completed
        setCountdown({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          state: "COMPLETED",
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [overview?.countdown]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-900">
      <PublicHeader />
      <div className="public-nav-spacer" aria-hidden="true" />

      {/* HERO SECTION WITH LIVE COUNTDOWN */}
      <section className="relative bg-sidebar text-white py-20 px-4 overflow-hidden border-b border-amber-900/30">
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/80 to-transparent z-10" />
        {event?.banner_url && (
          <img
            src={event.banner_url}
            alt="Hero Background"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-30 scale-105 filter blur-[2px]"
          />
        )}

        <div className="max-w-[1240px] mx-auto relative z-20 space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-golden-deep text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            {event?.edition || "2026"} Official International Edition
          </div>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-4xl sm:text-6xl font-bold text-white leading-tight tracking-tight">
              {event?.title || "MINTeX EXPO 2026"}
            </h1>
            <p className="text-lg text-gray-300 leading-relaxed">
              {event?.short_description ||
                "East Africa's most influential mining and technology summit bringing together global investors, government ministers, and mineral innovators."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-300">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-golden-bright" />
              <span className="font-semibold text-white">
                {event?.start_date} – {event?.end_date}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-golden-bright" />
              <span>{event?.venue || "Millennium Hall, Addis Ababa"}</span>
            </div>
          </div>

          {/* DYNAMIC COUNTDOWN BOX */}
          <div className="pt-4">
            {countdown.state === "LIVE" ? (
              <div className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/60 shadow-lg">
                <span className="relative flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500" />
                </span>
                <div>
                  <div className="text-xs font-medium text-emerald-300">
                    SUMMIT IS HAPPENING NOW
                  </div>
                  <div className="text-xl font-bold text-white">MINTeX Expo 2026 is Currently Live!</div>
                </div>
              </div>
            ) : countdown.state === "COMPLETED" ? (
              <div className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-gray-900/80 border border-gray-700">
                <CheckCircle className="w-6 h-6 text-emerald-400" />
                <div className="text-lg font-bold text-gray-200">Event Successfully Completed</div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-golden-bright flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Summit Commences In
                </div>
                <div className="grid grid-cols-4 gap-3 max-w-md">
                  {[
                    { label: "Days", val: countdown.days },
                    { label: "Hours", val: countdown.hours },
                    { label: "Minutes", val: countdown.minutes },
                    { label: "Seconds", val: countdown.seconds },
                  ].map((unit, i) => (
                    <div
                      key={i}
                      className="bg-black/60 border border-amber-500/30 backdrop-blur-md rounded-xl p-3 text-center"
                    >
                      <div className="text-3xl sm:text-4xl font-bold text-golden-bright font-mono tabular-nums">
                        {String(unit.val).padStart(2, "0")}
                      </div>
                      <div className="text-[10px] uppercase font-bold text-gray-400 mt-1">{unit.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CTA ACTION BUTTONS */}
          <div className="pt-2 flex flex-wrap gap-4">
            <Link href="/register?card=exhibitor-registration">
              <Button className="bg-golden-deep hover:bg-golden-deep/90 text-black font-bold text-sm px-6 h-12 shadow-lg">
                Register as Exhibitor
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/sponsor">
              <Button
                variant="outline"
                className="border-golden-bright bg-transparent text-golden-bright hover:bg-white/10 hover:text-golden-bright font-semibold text-sm px-6 h-12"
              >
                Sponsorship Packages
              </Button>
            </Link>
            <Link href="/register?card=visitor-pass">
              <Button
                variant="ghost"
                className="text-white hover:bg-white/10 font-semibold text-sm px-5 h-12"
              >
                Get Visitor Badge
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* QUICK STATS STRIP */}
      <section className="bg-white border-b py-6 px-4">
        <div className="max-w-[1240px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-[28px] font-bold text-golden-deep tabular-nums">{overview?.stats.totalDays || 6}</div>
            <div className="text-xs font-medium text-gray-500 mt-1">Days of Exhibition</div>
          </div>
          <div>
            <div className="text-2xl sm:text-[28px] font-bold text-golden-deep tabular-nums">{overview?.stats.totalSpeakers || 20}+</div>
            <div className="text-xs font-medium text-gray-500 mt-1">Global Speakers</div>
          </div>
          <div>
            <div className="text-2xl sm:text-[28px] font-bold text-golden-deep tabular-nums">{overview?.stats.totalExhibitors || 50}+</div>
            <div className="text-xs font-medium text-gray-500 mt-1">Exhibiting Companies</div>
          </div>
          <div>
            <div className="text-2xl sm:text-[28px] font-bold text-golden-deep tabular-nums">{overview?.stats.totalPrograms || 30}+</div>
            <div className="text-xs font-medium text-gray-500 mt-1">Sessions & Demos</div>
          </div>
        </div>
      </section>

      {/* DAILY EVENT PROGRAM & SCHEDULE */}
      <section className="max-w-[1240px] mx-auto px-4 py-16 space-y-10" id="schedule">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge variant="outline" className="border-golden-deep text-golden-deep text-xs font-medium">
            Full Expo Agenda
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">Daily Programs & Sessions</h2>
          <p className="text-sm text-gray-600">
            Explore daily keynote speeches, ministerial roundtables, B2B deal-making, and technical machinery demos.
          </p>

          {/* Agenda & Floor Plan Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (myAgenda.length === 0) {
                  toast.error("Bookmark sessions below to add them to your agenda first!");
                  return;
                }
                const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
                const icsUrl = `${baseUrl}/api/public/event-portal/my-agenda/export.ics?event_id=${event?.event_id}&program_ids=${myAgenda.join(",")}`;
                window.open(icsUrl, "_blank");
              }}
              className="border-golden-deep text-golden-deep hover:bg-amber-50 font-bold text-xs h-9"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export My Agenda (.ICS) ({myAgenda.length})
            </Button>

            <Link href="/floor-plan">
              <Button
                variant="outline"
                size="sm"
                className="border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-xs h-9"
              >
                <Building2 className="w-3.5 h-3.5 mr-1.5 text-golden-deep" />
                Interactive Floor Plan
              </Button>
            </Link>
          </div>
        </div>

        {/* Day Selector Tabs */}
        {days.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 border-b pb-4">
            {days.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDayId(d.id)}
                className={`px-5 py-3 rounded-xl text-xs font-bold transition-all text-left flex flex-col ${
                  selectedDayId === d.id
                    ? "bg-golden-deep text-black shadow-md scale-105"
                    : "bg-white border text-gray-700 hover:border-amber-300"
                }`}
              >
                <span className="text-[10px] uppercase tracking-wider opacity-80">Day {d.day_number}</span>
                <span className="font-bold text-sm">{d.date}</span>
              </button>
            ))}
          </div>
        )}

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              selectedCategory === "all"
                ? "bg-primary text-white"
                : "bg-white border text-gray-600 hover:bg-gray-100"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedCategory === c.slug
                  ? "bg-primary text-white"
                  : "bg-white border text-gray-600 hover:bg-gray-100"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Programs List */}
        <div className="space-y-4">
          {programs.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border text-gray-400">
              No programs scheduled for this selection.
            </div>
          ) : (
            programs.map((prog) => {
              const isSaved = myAgenda.includes(prog.id);
              return (
                <div
                  key={prog.id}
                  className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    {/* Time pill */}
                    <div className="flex md:flex-col items-center justify-center w-28 py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-golden-deep font-mono font-bold text-sm text-center">
                      <div>{prog.start_time}</div>
                      <span className="mx-1 md:my-0.5 text-xs text-amber-600">to</span>
                      <div>{prog.end_time}</div>
                    </div>

                    {/* Details */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {prog.category && (
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase tracking-wider"
                            style={{ backgroundColor: prog.category.color_code || "#94A3B8" }}
                          >
                            {prog.category.name}
                          </span>
                        )}
                        <span className="text-xs text-gray-500 flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {prog.venue?.name || prog.stage_or_area || "General Hall"}
                        </span>
                      </div>

                      <h3 className="font-bold text-lg text-gray-900 leading-snug">{prog.title}</h3>

                      {prog.short_description && (
                        <p className="text-xs text-gray-600 max-w-xl">{prog.short_description}</p>
                      )}

                      {/* Speakers */}
                      {prog.speakers && prog.speakers.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-xs text-gray-500 font-semibold">Speakers:</span>
                          {prog.speakers.map((spk) => (
                            <span
                              key={spk.id}
                              onClick={() => setSelectedSpeaker(spk)}
                              className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-amber-100 text-xs font-semibold text-gray-800 cursor-pointer flex items-center gap-1.5 transition-colors border"
                            >
                              <Mic className="w-3 h-3 text-golden-deep" />
                              {spk.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bookmark CTA */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleAgendaItem(prog.id, prog.title)}
                    className={`flex items-center gap-1.5 text-xs font-bold transition-all ${
                      isSaved
                        ? "bg-amber-500 text-black border-amber-500"
                        : "hover:border-golden-deep hover:text-golden-deep"
                    }`}
                  >
                    {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    {isSaved ? "Saved to Agenda" : "Add to Agenda"}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* FEATURED KEYNOTE SPEAKERS */}
      <section className="bg-white py-16 px-4 border-t" id="speakers">
        <div className="max-w-[1240px] mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <Badge variant="outline" className="border-golden-deep text-golden-deep text-xs font-medium">
                Dignitaries & Leaders
              </Badge>
              <h2 className="text-2xl sm:text-[28px] font-bold text-slate-900 mt-2 tabular-nums">Distinguished Speakers</h2>
            </div>
            <Link href="/speakers" className="text-xs font-bold text-golden-deep hover:underline flex items-center gap-1">
              View All Speakers ({speakers.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {speakers.slice(0, 4).map((spk) => (
              <div
                key={spk.id}
                onClick={() => setSelectedSpeaker(spk)}
                className="bg-slate-50 border border-gray-100 rounded-2xl overflow-hidden hover:shadow-lg transition-all group cursor-pointer"
              >
                <div className="aspect-[4/4] overflow-hidden bg-gray-200">
                  <img
                    src={spk.photo_url || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80"}
                    alt={spk.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 text-center space-y-1">
                  <h3 className="font-bold text-gray-900 group-hover:text-golden-deep transition-colors">{spk.name}</h3>
                  <p className="text-xs text-golden-deep font-semibold">{spk.job_title}</p>
                  <p className="text-xs text-gray-500">{spk.organization}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONFIRMED EXHIBITING COMPANIES */}
      <section className="max-w-[1240px] mx-auto px-4 py-16 space-y-10" id="exhibitors">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge variant="outline" className="border-golden-deep text-golden-deep text-xs font-medium">
              Global Pavilion
            </Badge>
            <h2 className="text-2xl sm:text-[28px] font-bold text-slate-900 mt-2 tabular-nums">Featured Exhibitors & Booths</h2>
          </div>
          <Link href="/exhibitors" className="text-xs font-bold text-golden-deep hover:underline flex items-center gap-1">
            Browse All Exhibitors ({exhibitors.length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {exhibitors.slice(0, 8).map((ex) => (
            <div
              key={ex.id}
              onClick={() => setSelectedExhibitor(ex)}
              className="bg-white border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  {ex.booth ? (
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-50 text-golden-deep border border-amber-200">
                      {ex.booth.slot_code}
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-400 italic">Pavilion</span>
                  )}
                  <span className="text-[11px] text-gray-500">{ex.country || "Ethiopia"}</span>
                </div>
                <h3 className="font-bold text-gray-900 leading-snug">{ex.company_name}</h3>
                <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                  {ex.business_category}
                </span>
                <p className="text-xs text-gray-600 line-clamp-2">{ex.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs text-golden-deep font-semibold">
                <span>View Showcase</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SPEAKER DETAIL MODAL */}
      <Dialog open={!!selectedSpeaker} onOpenChange={() => setSelectedSpeaker(null)}>
        <DialogContent className="max-w-lg">
          {selectedSpeaker && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 border flex-shrink-0">
                  <img
                    src={selectedSpeaker.photo_url || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80"}
                    alt={selectedSpeaker.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedSpeaker.name}</h3>
                  <div className="text-xs text-golden-deep font-semibold">{selectedSpeaker.job_title}</div>
                  <div className="text-xs text-gray-500">{selectedSpeaker.organization} ({selectedSpeaker.country})</div>
                </div>
              </div>

              <div className="text-xs text-gray-700 leading-relaxed border-t pt-3">
                {selectedSpeaker.biography || "No biography provided."}
              </div>

              {selectedSpeaker.expertise_areas && selectedSpeaker.expertise_areas.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-bold text-gray-900">Expertise:</div>
                  <div className="flex flex-wrap gap-1">
                    {selectedSpeaker.expertise_areas.map((exp, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-full bg-gray-100 text-[10px] font-semibold text-gray-700">
                        {exp}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* EXHIBITOR DETAIL MODAL */}
      <Dialog open={!!selectedExhibitor} onOpenChange={() => setSelectedExhibitor(null)}>
        <DialogContent className="max-w-xl">
          {selectedExhibitor && (
            <div className="space-y-4 pt-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedExhibitor.company_name}</h3>
                  <div className="text-xs text-golden-deep font-semibold">{selectedExhibitor.business_category} · {selectedExhibitor.country}</div>
                </div>
                {selectedExhibitor.booth && (
                  <div className="text-right">
                    <span className="font-mono text-sm font-bold px-3 py-1 rounded bg-golden-deep text-black">
                      {selectedExhibitor.booth.slot_code}
                    </span>
                    <div className="text-[10px] text-gray-500 mt-1">{selectedExhibitor.booth.area_name}</div>
                  </div>
                )}
              </div>

              <p className="text-xs text-gray-700 leading-relaxed border-t pt-3">
                {selectedExhibitor.description}
              </p>

              {selectedExhibitor.website && (
                <a
                  href={selectedExhibitor.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-golden-deep hover:underline flex items-center gap-1"
                >
                  Visit Company Website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

