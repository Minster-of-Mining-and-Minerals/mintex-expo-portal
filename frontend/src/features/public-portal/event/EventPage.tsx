"use client";

/**
 * Public event page (/event), design "A · Summit with countdown".
 * Data and behaviour are the same as before: overview, daily schedule, speakers,
 * exhibitors, the visitor agenda in localStorage and the agenda .ics export.
 */

import { useMemo, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  useGetPublicDailyScheduleQuery,
  useGetPublicEventOverviewQuery,
  useGetPublicExhibitorsQuery,
  useGetPublicSpeakersQuery,
} from "@/redux/api/eventManagementApi";
import type { CompanyExhibitionProfileItem, SpeakerItem } from "@/redux/types/eventManagement";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  ExternalLink,
  MapPin,
  Mic,
  ShieldCheck,
  Sprout,
  Star,
  TrendingUp,
} from "lucide-react";
import { useEventCountdown, type Countdown } from "./useEventCountdown";
import { useVisitorAgenda } from "./useVisitorAgenda";
import {
  AgendaButton,
  SpeakerCard,
  SpeakerPhoto,
  SpeakerProfileDialog,
  SpeakerSocials,
  hhmm,
  sessionRoom,
  sessionWhen,
  sortedSessions,
  BELOW_NAV_DIALOG,
} from "./speakerUi";

const HERO_FALLBACK = "/mintex/mining-trucks.jpg";
const VENUE_PHOTO = "/mintex/hands.jpg";
const SPEAKER_PREVIEW = 4;

const pill =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-[26px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
const pillGold = `${pill} bg-[#E8C468] text-[#052B40] hover:bg-[#F0D27F] focus-visible:ring-[#E8C468] focus-visible:ring-offset-[#052B40]`;
const pillGhostDark = `${pill} border-[1.5px] border-white/80 text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-[#052B40]`;
const pillNavy = `${pill} bg-[#073A55] text-white hover:bg-[#052B40] focus-visible:ring-[#073A55]`;
const pillOutline = `${pill} border-[1.5px] border-[#073A55] text-[#073A55] hover:bg-[#E8F0F4] focus-visible:ring-[#073A55]`;

/** "21–26 December 2026", "30 Dec 2026 – 4 Jan 2027", or "" */
function dateRange(start?: string, end?: string): string {
  if (!start) return "";
  const s = new Date(`${start}T00:00:00`);
  const e = end ? new Date(`${end}T00:00:00`) : s;
  if (Number.isNaN(s.getTime())) return start;
  const full = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  if (Number.isNaN(e.getTime()) || s.getTime() === e.getTime()) return full(s);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    return `${s.getDate()}–${full(e)}`;
  }
  const short = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${short(s)} – ${short(e)}`;
}

function shortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** Downloads a one-event .ics file built in the browser. */
function downloadEventIcs(opts: { title: string; start?: string | null; end?: string | null; location?: string; description?: string }) {
  if (!opts.start) return;
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (v = "") => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MINTEX Expo//Event//EN",
    "BEGIN:VEVENT",
    `UID:${stamp(opts.start)}-mintex-expo`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(opts.start)}`,
    `DTEND:${stamp(opts.end || opts.start)}`,
    `SUMMARY:${esc(opts.title)}`,
    `LOCATION:${esc(opts.location)}`,
    `DESCRIPTION:${esc(opts.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "mintex-expo.ics";
  a.click();
  URL.revokeObjectURL(url);
}

function SectionHeading({
  eyebrow,
  title,
  id,
  intro,
  dark,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  id: string;
  intro?: ReactNode;
  dark?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div className="flex max-w-[680px] flex-col gap-2.5">
        <span className={`text-[13px] font-bold uppercase tracking-[0.08em] ${dark ? "text-[#E8C468]" : "text-[#8B6A0E]"}`}>
          {eyebrow}
        </span>
        <h2 id={id} className={`text-3xl font-extrabold leading-tight sm:text-[40px] ${dark ? "text-white" : "text-[#052B40]"}`}>
          {title}
        </h2>
        {intro && <p className={`text-[17px] leading-relaxed ${dark ? "text-white/80" : "text-slate-600"}`}>{intro}</p>}
      </div>
      {action}
    </div>
  );
}

function CountdownBlock({ cd, totalDays }: { cd: Countdown; totalDays: number }) {
  if (cd.state === "LIVE") {
    return (
      <div className="inline-flex w-fit items-center gap-3 rounded-[14px] border border-green-400/50 bg-green-600/15 px-5 py-3.5">
        <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-600" />
        </span>
        <span className="flex flex-col">
          <span className="text-xs font-bold uppercase tracking-[0.06em] text-green-300">Happening now</span>
          <span className="text-lg font-bold text-white">
            {totalDays > 0 ? `Day ${Math.min(cd.liveDay, totalDays)} of ${totalDays}` : "The event is live"}
          </span>
        </span>
      </div>
    );
  }
  if (cd.state === "COMPLETED") {
    return (
      <div className="inline-flex w-fit items-center gap-3 rounded-[14px] border border-white/25 bg-white/[0.08] px-5 py-3.5">
        <CheckCircle2 className="h-[22px] w-[22px] text-[#E8C468]" aria-hidden="true" />
        <span className="text-[17px] font-bold text-white">Event completed. Thank you for joining.</span>
      </div>
    );
  }
  const units: [number, string][] = [
    [cd.days, "Days"],
    [cd.hours, "Hours"],
    [cd.minutes, "Minutes"],
    [cd.seconds, "Seconds"],
  ];
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#E8C468]">Doors open in</span>
      {/* Screen readers get the day count only, not a value that changes every second */}
      <span className="sr-only">
        Doors open in {cd.days} days and {cd.hours} hours
      </span>
      <div aria-hidden="true" className="flex flex-wrap gap-2.5 tabular-nums">
        {units.map(([v, label]) => (
          <span
            key={label}
            className="flex min-w-[70px] flex-col items-center rounded-xl border border-[#E8C468]/40 bg-white/[0.08] px-2 py-3"
          >
            <span className="text-[30px] font-extrabold leading-tight text-[#E8C468]">{String(v).padStart(2, "0")}</span>
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-white/75">{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const THEMES = [
  { icon: TrendingUp, title: "Investment & finance", text: "Licensing rounds, project finance and partnerships for exploration and production." },
  { icon: ShieldCheck, title: "Policy & regulation", text: "Ministerial roundtables on the legal framework, permits and fiscal regime." },
  { icon: Cpu, title: "Technology & equipment", text: "Live machinery demos, digital mining and processing technology." },
  { icon: Sprout, title: "Sustainability & communities", text: "Responsible mining, artisanal miners and local value addition." },
];

const PASSES = [
  {
    title: "Visitor",
    text: "Exhibition floor, public sessions and the digital pass on your phone.",
    points: ["Exhibition access, all days", "Personal agenda", "QR check-in"],
    href: "/register?card=visitor-pass",
    cta: "Get visitor pass",
  },
  {
    title: "Exhibitor",
    text: "Book a booth, showcase your company and meet buyers through B2B matchmaking.",
    points: ["Choose your own booth", "Company showcase page", "B2B meeting requests"],
    href: "/register?card=exhibitor-registration",
    cta: "Register as exhibitor",
    highlight: true,
  },
  {
    title: "Sponsor",
    text: "Put your brand in front of the sector's decision makers, all week.",
    points: ["Brand visibility on site and online", "Speaking opportunities", "Premium booth location"],
    href: "/sponsor",
    cta: "Sponsorship packages",
  },
];

export default function EventPage() {
  const { data: overviewResp } = useGetPublicEventOverviewQuery();
  const overview = overviewResp?.data;
  const event = overview?.event;
  // The overview sends the id as `id`; other event payloads call it `event_id`.
  const eventId = event?.event_id ?? (event as { id?: string } | undefined)?.id;
  const days = useMemo(() => overview?.days ?? [], [overview?.days]);

  const [pickedDayId, setSelectedDayId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  // Day 1 until the visitor picks another day
  const selectedDayId = pickedDayId || days[0]?.id || "";

  const { data: scheduleResp, isFetching: scheduleLoading } = useGetPublicDailyScheduleQuery(
    {
      event_id: eventId,
      event_day_id: selectedDayId || undefined,
      category_slug: selectedCategory !== "all" ? selectedCategory : undefined,
    },
    { skip: !eventId }
  );
  const programs = scheduleResp?.data?.programs ?? [];
  const categories = scheduleResp?.data?.categories ?? [];

  const { data: speakersResp } = useGetPublicSpeakersQuery();
  const speakers = useMemo(() => speakersResp?.data ?? [], [speakersResp?.data]);
  const { data: exhibitorsResp } = useGetPublicExhibitorsQuery({ event_id: eventId }, { skip: !eventId });
  const exhibitors = exhibitorsResp?.data ?? [];

  const { agenda, isSaved, toggle } = useVisitorAgenda();
  const [openSpeaker, setOpenSpeaker] = useState<SpeakerItem | null>(null);
  const [openExhibitor, setOpenExhibitor] = useState<CompanyExhibitionProfileItem | null>(null);

  const cd = useEventCountdown(overview?.countdown?.target_datetime, overview?.countdown?.end_datetime);

  // Speakers: featured ones rotate in the spotlight; the grid shows a few, the rest are on /speakers
  const featured = useMemo(() => {
    const f = speakers.filter((s) => s.is_featured);
    return f.length > 0 ? f : speakers.slice(0, 1);
  }, [speakers]);
  const [featIndex, setFeatIndex] = useState(0);
  const feat = featured.length ? featured[((featIndex % featured.length) + featured.length) % featured.length] : null;
  const featSession = feat ? sortedSessions(feat)[0] : undefined;
  const preview = speakers.slice(0, SPEAKER_PREVIEW);
  const countries = new Set(speakers.map((s) => s.country).filter(Boolean)).size;

  const title = event?.title || "MINTEX Expo 2026";
  const venue = event?.venue || "Millennium Hall, Addis Ababa";
  const dates = dateRange(event?.start_date, event?.end_date);
  const stats = overview?.stats;

  const exportAgenda = () => {
    if (agenda.length === 0) {
      toast.error("Bookmark sessions below to add them to your agenda first!");
      return;
    }
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
    window.open(
      `${baseUrl}/public/event-portal/my-agenda/export.ics?event_id=${eventId}&program_ids=${agenda.join(",")}`,
      "_blank"
    );
  };

  const addEventToCalendar = () =>
    downloadEventIcs({
      title,
      start: overview?.countdown?.target_datetime,
      end: overview?.countdown?.end_datetime,
      location: [venue, event?.address].filter(Boolean).join(", "),
      description: event?.short_description,
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />
      <main>

      {/* ===== HERO ===== */}
      <header className="relative overflow-hidden bg-[#052B40] text-white">
        <img
          src={event?.banner_url || HERO_FALLBACK}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[60%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,43,64,0.96)_0%,rgba(5,43,64,0.82)_45%,rgba(5,43,64,0.35)_100%)]"
        />
        <div className="relative mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pb-40 pt-[calc(var(--public-nav-h)+4.5rem)] sm:px-6">
          <span className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium">
            <span aria-hidden="true" className="h-[9px] w-[9px] rounded-full bg-[#E8C468]" />
            {event?.edition || "2026"} · Official International Edition
          </span>
          <h1 className="max-w-[820px] text-[clamp(40px,6vw,76px)] font-extrabold leading-[1.04] tracking-[-0.02em]">{title}</h1>
          <p className="max-w-[640px] text-lg leading-relaxed text-white/90 sm:text-[19px]">
            {event?.short_description ||
              "East Africa's mining and technology summit, bringing together global investors, government ministers and mineral innovators in Addis Ababa."}
          </p>
          {cd && (
            <div className="pt-2">
              <CountdownBlock cd={cd} totalDays={days.length} />
            </div>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/register?card=visitor-pass" className={pillGold}>
              Get your visitor pass <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
            <Link href="/register?card=exhibitor-registration" className={pillGhostDark}>
              Exhibit at MINTEX
            </Link>
          </div>
        </div>
      </header>

      {/* ===== KEY FACTS (overlaps the hero) ===== */}
      <section aria-label="Key facts" className="relative mx-auto -mt-24 max-w-[1280px] px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_rgba(3,30,45,0.16)] md:grid-cols-3">
          <div className="flex items-start gap-3.5 border-b border-slate-200 px-7 py-6 md:border-b-0 md:border-r">
            <CalendarDays className="h-[26px] w-[26px] shrink-0 text-[#8B6A0E]" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-slate-600">Dates</span>
              <span className="text-lg font-bold">{dates || "To be announced"}</span>
            </div>
          </div>
          <div className="flex items-start gap-3.5 border-b border-slate-200 px-7 py-6 md:border-b-0 md:border-r">
            <MapPin className="h-[26px] w-[26px] shrink-0 text-[#8B6A0E]" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-slate-600">Venue</span>
              <span className="text-lg font-bold">{venue}</span>
            </div>
          </div>
          {cd?.state === "LIVE" ? (
            <a href="#programme" className="flex items-center justify-center gap-2.5 bg-[#073A55] px-7 py-6 text-[17px] font-bold text-white hover:bg-[#052B40]">
              Today&apos;s programme <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>
          ) : cd?.state === "COMPLETED" ? (
            <Link href="/gallery" className="flex items-center justify-center gap-2.5 bg-[#073A55] px-7 py-6 text-[17px] font-bold text-white hover:bg-[#052B40]">
              View highlights <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
          ) : cd ? (
            <button
              type="button"
              onClick={addEventToCalendar}
              className="flex items-center justify-center gap-2.5 bg-[#073A55] px-7 py-6 text-[17px] font-bold text-white hover:bg-[#052B40]"
            >
              Add to calendar <Download className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          ) : (
            <Link href="/register?card=visitor-pass" className="flex items-center justify-center gap-2.5 bg-[#073A55] px-7 py-6 text-[17px] font-bold text-white hover:bg-[#052B40]">
              Register <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      {/* ===== AT A GLANCE ===== */}
      <section aria-label="At a glance" className="mx-auto max-w-[1280px] px-4 pb-6 pt-[72px] sm:px-6">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            [`${stats?.totalDays || 6}`, "Days of exhibition"],
            [`${stats?.totalSpeakers || 20}+`, "Global speakers"],
            [`${stats?.totalExhibitors || 50}+`, "Exhibiting companies"],
            [`${stats?.totalPrograms || 30}+`, "Sessions & demos"],
          ].map(([n, label]) => (
            <div key={label} className="flex flex-col gap-1.5 border-t-[3px] border-[#E8C468] pt-[18px]">
              <span className="text-4xl font-extrabold tabular-nums text-[#052B40] sm:text-[44px]">{n}</span>
              <span className="text-[15px] text-slate-600">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ===== THEMES ===== */}
      <section aria-labelledby="themes-h" className="mx-auto max-w-[1280px] px-4 py-[72px] sm:px-6">
        <SectionHeading
          id="themes-h"
          eyebrow={`${event?.edition || "2026"} themes`}
          title="Four conversations shaping Ethiopia's mining future"
          action={
            <a href="#programme" className="inline-flex min-h-11 items-center font-semibold text-[#073A55] hover:text-[#052B40] hover:underline">
              See the programme →
            </a>
          }
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {THEMES.map(({ icon: Icon, title: t, text }) => (
            <article key={t} className="flex flex-col gap-3.5 rounded-[14px] border border-slate-200 bg-white p-7">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F0F4] text-[#073A55]">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="text-xl font-bold text-[#052B40]">{t}</h3>
              <p className="text-[15px] leading-relaxed text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ===== PROGRAMME ===== */}
      <section id="programme" aria-labelledby="prog-h" className="scroll-mt-[var(--public-nav-h)] bg-[#052B40] text-white">
        <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6">
          <SectionHeading
            dark
            id="prog-h"
            eyebrow="Programme"
            title={days.length ? `${days.length} days, one agenda` : "Programme"}
            intro="Pick a day, then add sessions to your personal agenda."
            action={
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={exportAgenda} className={`${pillGold} min-h-[46px] px-5 text-[15px]`}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Export my agenda ({agenda.length})
                </button>
                <Link href="/floor-plan" className={`${pillGhostDark} min-h-[46px] px-5 text-[15px] font-semibold`}>
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  Booths
                </Link>
              </div>
            }
          />

          {days.length === 0 ? (
            <p className="rounded-[14px] border border-white/15 bg-white/[0.04] p-10 text-center text-white/80">
              The programme will be published here soon.
            </p>
          ) : (
            <>
              {/* Day cards act as the day tabs */}
              <div role="group" aria-label="Choose a day" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                {days.map((d) => {
                  const on = d.id === selectedDayId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSelectedDayId(d.id)}
                      className={`flex flex-col gap-2 rounded-[14px] border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C468] ${
                        on
                          ? "border-[#E8C468] bg-[#E8C468] text-[#052B40]"
                          : "border-white/15 bg-white/[0.04] text-white hover:border-white/40"
                      }`}
                    >
                      <span className={`text-[13px] font-bold ${on ? "text-[#052B40]" : "text-[#E8C468]"}`}>
                        Day {d.day_number} · {shortDate(d.date)}
                      </span>
                      {(d.title || d.theme) && <span className="text-base font-bold leading-snug">{d.title || d.theme}</span>}
                    </button>
                  );
                })}
              </div>

              {categories.length > 0 && (
                <div role="group" aria-label="Filter by category" className="mt-6 flex flex-wrap gap-2">
                  {[{ id: "all", slug: "all", name: "All sessions" }, ...categories].map((c) => {
                    const on = selectedCategory === c.slug;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSelectedCategory(c.slug)}
                        className={`min-h-[42px] rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C468] ${
                          on ? "border-white bg-white text-[#052B40]" : "border-white/30 text-white hover:bg-white/10"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <ul className="mt-6 flex flex-col gap-3" aria-busy={scheduleLoading}>
                {programs.length === 0 ? (
                  <li className="rounded-[14px] bg-white p-10 text-center text-slate-600">
                    {scheduleLoading ? "Loading sessions…" : "No sessions scheduled for this selection."}
                  </li>
                ) : (
                  programs.map((prog) => {
                    const room = sessionRoom(prog);
                    return (
                      <li
                        key={prog.id}
                        className="flex flex-col gap-5 rounded-[14px] bg-white p-5 text-slate-900 md:flex-row md:items-center md:justify-between md:p-6"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
                          <span className="w-fit shrink-0 rounded-xl bg-[#FBF5E3] px-3.5 py-2 text-center font-bold tabular-nums text-[#6B500A] md:w-28">
                            {hhmm(prog.start_time)}
                            <span className="mx-1 font-normal md:mx-0 md:block md:text-xs">to</span>
                            {hhmm(prog.end_time)}
                          </span>
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {prog.category && (
                                <span
                                  className="rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white"
                                  style={{ backgroundColor: prog.category.color_code || "#475569" }}
                                >
                                  {prog.category.name}
                                </span>
                              )}
                              {room && (
                                <span className="flex items-center gap-1 text-[13px] font-semibold text-slate-600">
                                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                  {room}
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg font-bold leading-snug text-[#052B40]">{prog.title}</h3>
                            {prog.short_description && <p className="max-w-xl text-sm text-slate-600">{prog.short_description}</p>}
                            {!!prog.speakers?.length && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {prog.speakers.map((spk) => (
                                  <button
                                    key={spk.id}
                                    type="button"
                                    onClick={() => setOpenSpeaker(speakers.find((s) => s.id === spk.id) ?? spk)}
                                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-[13px] font-semibold text-slate-800 hover:border-[#073A55] hover:bg-[#E8F0F4]"
                                  >
                                    <Mic className="h-3.5 w-3.5 text-[#8B6A0E]" aria-hidden="true" />
                                    {spk.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <AgendaButton saved={isSaved(prog.id)} onClick={() => toggle(prog.id, prog.title)} />
                      </li>
                    );
                  })
                )}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* ===== SPEAKERS ===== */}
      {speakers.length > 0 && (
        <section id="speakers" aria-labelledby="spk-h" className="scroll-mt-[var(--public-nav-h)] bg-white">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-9 px-4 py-[88px] sm:px-6">
            <SectionHeading
              id="spk-h"
              eyebrow="Speakers"
              title="Distinguished speakers"
              intro={
                countries > 1
                  ? `Ministers, industry leaders and technical experts from ${countries} countries share the stage at MINTEX.`
                  : "Ministers, industry leaders and technical experts share the stage at MINTEX."
              }
              action={
                <Link href="/speakers" className={`${pillOutline} min-h-[46px] px-5`}>
                  All {speakers.length} speakers <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            />

            {feat && (
              <article
                aria-roledescription="carousel"
                aria-label="Featured speakers"
                className="flex flex-wrap overflow-hidden rounded-[20px] bg-[#052B40] text-white shadow-[0_20px_44px_rgba(3,30,45,0.18)]"
              >
                <span className="relative flex min-h-[340px] flex-[1_1_340px] md:min-h-[420px]">
                  <span className="absolute inset-0 flex">
                    <SpeakerPhoto speaker={feat} dark className="h-full w-full" silhouetteClass="w-[78%] max-w-[360px]" />
                  </span>
                  {feat.is_featured && (
                    <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-[#E8C468] px-3 py-1.5 text-[13px] font-bold text-[#052B40]">
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Featured
                    </span>
                  )}
                </span>
                <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-[18px] p-6 sm:p-10">
                  {feat.category && (
                    <span className="w-fit rounded-md border border-[#E8C468]/60 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.04em] text-[#E8C468]">
                      {feat.category}
                    </span>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[28px] font-extrabold leading-tight sm:text-[34px]">{feat.name}</h3>
                    <span className="text-[17px] text-white/90">
                      {[feat.job_title, feat.organization].filter(Boolean).join(" · ")}
                    </span>
                    {feat.country && (
                      <span className="inline-flex items-center gap-1.5 text-sm text-white/75">
                        <MapPin className="h-[15px] w-[15px]" aria-hidden="true" />
                        {feat.country}
                      </span>
                    )}
                  </div>
                  {feat.biography && (
                    <p className="line-clamp-4 max-w-[640px] text-base leading-relaxed text-white/85">{feat.biography}</p>
                  )}
                  {featSession && (
                    <div className="flex items-center gap-3.5 rounded-[14px] border border-white/15 bg-white/[0.07] px-[18px] py-4">
                      <Mic className="h-[22px] w-[22px] shrink-0 text-[#E8C468]" aria-hidden="true" />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-xs font-semibold text-[#E8C468]">Speaking at</span>
                        <span className="text-base font-bold">{featSession.title}</span>
                        <span className="text-sm text-white/75">
                          {[sessionWhen(featSession), sessionRoom(featSession)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </div>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button type="button" onClick={() => setOpenSpeaker(feat)} className={`${pillGold} min-h-12 px-[22px]`}>
                        View profile
                      </button>
                      <SpeakerSocials speaker={feat} onDark />
                    </div>
                    {featured.length > 1 && (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setFeatIndex((i) => i - 1)}
                          aria-label="Previous featured speaker"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/35 hover:bg-white/10"
                        >
                          <ChevronLeft className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                        <span aria-live="polite" className="min-w-11 text-center text-sm tabular-nums text-white/80">
                          {featured.indexOf(feat) + 1} / {featured.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFeatIndex((i) => i + 1)}
                          aria-label="Next featured speaker"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/35 hover:bg-white/10"
                        >
                          <ChevronRight className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )}

            <ul className="grid grid-cols-2 gap-3 sm:gap-[22px] lg:grid-cols-4">
              {preview.map((s) => (
                <SpeakerCard key={s.id} speaker={s} onOpen={() => setOpenSpeaker(s)} />
              ))}
            </ul>

            <div className="flex flex-col items-center gap-3.5 pt-1">
              {speakers.length > SPEAKER_PREVIEW && (
                <Link href="/speakers" className={pillNavy}>
                  View all {speakers.length} speakers <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
                </Link>
              )}
              <p className="text-center text-[15px] text-slate-600">
                Interested in speaking at MINTEX?{" "}
                <Link href="/contact" className="font-bold text-[#073A55] hover:underline">
                  Contact the programme team
                </Link>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ===== EXHIBITORS ===== */}
      {exhibitors.length > 0 && (
        <section id="exhibitors" aria-labelledby="exh-h" className="mx-auto max-w-[1280px] scroll-mt-[var(--public-nav-h)] px-4 py-20 sm:px-6">
          <SectionHeading
            id="exh-h"
            eyebrow="On the floor"
            title="Featured exhibitors"
            action={
              <Link href="/exhibitors" className={`${pillOutline} min-h-[46px] px-5`}>
                All {exhibitors.length} exhibitors <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {exhibitors.slice(0, 8).map((ex) => (
              <li key={ex.id} className="flex">
                <button
                  type="button"
                  onClick={() => setOpenExhibitor(ex)}
                  className="group flex flex-1 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-left transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]"
                >
                  <span className="flex items-center justify-between gap-2">
                    {ex.booth ? (
                      <span className="rounded bg-[#FBF5E3] px-2.5 py-1 font-mono text-xs font-bold text-[#6B500A]">
                        Booth {ex.booth.slot_code}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Pavilion</span>
                    )}
                    {ex.country && <span className="text-xs text-slate-600">{ex.country}</span>}
                  </span>
                  <span className="text-lg font-bold leading-snug text-[#052B40] group-hover:underline">{ex.company_name}</span>
                  {ex.business_category && (
                    <span className="w-fit rounded bg-[#E8F0F4] px-2 py-0.5 text-xs font-semibold text-[#073A55]">
                      {ex.business_category}
                    </span>
                  )}
                  {ex.description && <span className="line-clamp-2 text-sm text-slate-600">{ex.description}</span>}
                  <span className="mt-auto flex items-center gap-1.5 border-t border-slate-200 pt-3 text-sm font-semibold text-[#073A55]">
                    View showcase <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ===== PASSES ===== */}
      <section aria-labelledby="pass-h" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6">
          <SectionHeading id="pass-h" eyebrow="Take part" title="Choose how you join" />
          <div className="grid gap-5 md:grid-cols-3">
            {PASSES.map((p) => (
              <article
                key={p.title}
                className={`flex flex-col gap-4 rounded-2xl p-[30px] ${
                  p.highlight ? "border-2 border-[#073A55] shadow-[0_14px_30px_rgba(7,58,85,0.12)]" : "border border-slate-200"
                }`}
              >
                {p.highlight && (
                  <span className="w-fit rounded-full bg-[#FBF5E3] px-2.5 py-1 text-xs font-bold text-[#8B6A0E]">Most requested</span>
                )}
                <h3 className="text-[22px] font-bold text-[#052B40]">{p.title}</h3>
                <p className="text-[15px] leading-relaxed text-slate-600">{p.text}</p>
                <ul className="flex list-disc flex-col gap-2 pl-[18px] text-[15px] text-slate-700">
                  {p.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <Link href={p.href} className={`${p.highlight ? pillNavy : pillOutline} mt-auto min-h-12`}>
                  {p.cta}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== VENUE ===== */}
      <section aria-labelledby="venue-h" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <img src={VENUE_PHOTO} alt="Raw minerals held in two hands" className="aspect-[4/3] w-full rounded-2xl object-cover" />
          <div className="flex flex-col gap-[18px]">
            <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8B6A0E]">Venue</span>
            <h2 id="venue-h" className="text-3xl font-extrabold leading-tight text-[#052B40] sm:text-[40px]">
              {venue}
            </h2>
            {(event?.address || event?.location) && (
              <p className="flex items-start gap-2 text-base leading-relaxed text-slate-600">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#8B6A0E]" aria-hidden="true" />
                {[event?.address, event?.location].filter(Boolean).join(", ")}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href="/floor-plan" className={`${pillNavy} min-h-12`}>
                See the booths
              </Link>
              <Link href="/help" className={`${pillOutline} min-h-12`}>
                Questions? Help &amp; contact
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CLOSING CTA ===== */}
      <section className="bg-[#073A55] text-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-4 py-16 sm:px-6">
          <h2 className="max-w-[640px] text-[28px] font-extrabold leading-tight sm:text-[34px]">Be part of {title}</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className={pillGold}>
              Register now
            </Link>
            <Link href="/sponsor" className={pillGhostDark}>
              Become a sponsor
            </Link>
          </div>
        </div>
      </section>

      <SpeakerProfileDialog speaker={openSpeaker} onClose={() => setOpenSpeaker(null)} />

      {/* Exhibitor details */}
      <Dialog open={!!openExhibitor} onOpenChange={(o) => !o && setOpenExhibitor(null)}>
        <DialogContent className={`${BELOW_NAV_DIALOG} sm:max-w-xl`}>
          {openExhibitor && (
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex items-start justify-between gap-4 pr-6">
                <div className="flex flex-col gap-1">
                  <DialogTitle className="text-xl font-bold text-[#052B40]">{openExhibitor.company_name}</DialogTitle>
                  <DialogDescription className="text-sm font-semibold text-[#8B6A0E]">
                    {[openExhibitor.business_category, openExhibitor.country].filter(Boolean).join(" · ")}
                  </DialogDescription>
                </div>
                {openExhibitor.booth && (
                  <div className="text-right">
                    <span className="rounded bg-[#073A55] px-3 py-1 font-mono text-sm font-bold text-white">
                      {openExhibitor.booth.slot_code}
                    </span>
                    <div className="mt-1 text-xs text-slate-600">{openExhibitor.booth.area_name}</div>
                  </div>
                )}
              </div>
              {openExhibitor.description && (
                <p className="border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-700">{openExhibitor.description}</p>
              )}
              {openExhibitor.website && (
                <a
                  href={openExhibitor.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-fit items-center gap-1 text-sm font-bold text-[#073A55] hover:underline"
                >
                  Visit company website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      </main>
      <SiteFooter />
    </div>
  );
}
