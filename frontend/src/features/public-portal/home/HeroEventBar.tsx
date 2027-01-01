"use client";

/**
 * Hero add-ons: the slim glass countdown card beside the hero text (design "X1": countdown,
 * progress line, dates, calendar button) and the news ticker along the bottom.
 * Both read the public event overview and change with the event stage:
 * before → countdown + "Add to calendar"; during → "Live now" + today's programme;
 * after → thank-you + highlights. Nothing renders until there is an event.
 */

import { useState } from "react";
import { useLocale } from "next-intl";
import { ArrowRight, CalendarPlus, Pause, Play } from "lucide-react";

import { Link } from "@/i18n/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";
import { useGetPublicRegistrationCardsQuery } from "@/redux/api/registrationApi";
import { useGetPublicNewsAnnouncementsQuery } from "@/redux/api/websiteApi";
import { useEventCountdown, type Countdown } from "@/features/public-portal/event/useEventCountdown";
import type { PublicEventOverview } from "@/redux/types/eventManagement";

type OverviewEvent = PublicEventOverview["event"];

const SPONSOR_CARD = "sponsor-registration";
/** The progress line fills over the last 100 days before opening. */
const RUN_UP_DAYS = 100;

// ─── Dates ───────────────────────────────────────────────────────────────────
/** "2026-12-21" → a calendar date that does not shift with the visitor's time zone. */
function day(iso: string | undefined, opts: Intl.DateTimeFormatOptions) {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(d);
}

function dateRange(start?: string, end?: string) {
  if (!start) return "";
  if (!end || end.slice(0, 10) === start.slice(0, 10)) return day(start, { day: "numeric", month: "long", year: "numeric" });
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const first = day(start, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" });
  return `${first}–${day(end, { day: "numeric", month: "long", year: "numeric" })}`;
}

function daysBetween(start?: string, end?: string) {
  if (!start) return 1;
  const a = Date.parse(`${start.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${(end || start).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(a) || Number.isNaN(b) ? 1 : Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

/** Wall-clock date + time in an IANA zone → UTC Date (Addis Ababa is UTC+3 all year). */
function zonedToUtc(date: string, time: string | undefined, tz: string | undefined) {
  const [h = "09", m = "00"] = (time || "09:00").split(":");
  const asUtc = Date.parse(`${date.slice(0, 10)}T${h.padStart(2, "0")}:${m.padStart(2, "0")}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  let offsetMin = 180;
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: tz || "Africa/Addis_Ababa", timeZoneName: "longOffset" })
      .formatToParts(new Date(asUtc))
      .find((p) => p.type === "timeZoneName")?.value;
    const match = name?.match(/GMT([+-])(\d{2}):?(\d{2})?/);
    offsetMin = match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] || 0)) : 0;
  } catch {
    /* keep the Addis Ababa default */
  }
  return new Date(asUtc - offsetMin * 60_000);
}

// ─── Calendar links ──────────────────────────────────────────────────────────
function calendarData(event: OverviewEvent) {
  if (!event?.start_date) return null;
  const start = zonedToUtc(event.start_date, event.start_time, event.timezone);
  const end = zonedToUtc(event.end_date || event.start_date, event.end_time || "18:00", event.timezone);
  if (!start || !end) return null;
  // "Millennium Hall, Addis Ababa" + "Addis Ababa, Ethiopia" → each place named once
  const parts = [event.venue, event.address, event.location].flatMap((v) => (v ?? "").split(",")).map((v) => v.trim());
  const location = parts.filter((v, i) => v && parts.findIndex((w) => w.toLowerCase() === v.toLowerCase()) === i).join(", ");
  const details = [event.short_description, typeof window !== "undefined" ? window.location.origin : ""]
    .filter(Boolean)
    .join("\n\n");
  return { title: event.title, start, end, location, details };
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function googleUrl(c: NonNullable<ReturnType<typeof calendarData>>) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: c.title,
    dates: `${stamp(c.start)}/${stamp(c.end)}`,
    details: c.details,
    location: c.location,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function outlookUrl(c: NonNullable<ReturnType<typeof calendarData>>) {
  const q = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: c.title,
    startdt: c.start.toISOString(),
    enddt: c.end.toISOString(),
    location: c.location,
    body: c.details,
  });
  return `https://outlook.live.com/calendar/0/action/compose?${q}`;
}

function downloadIcs(c: NonNullable<ReturnType<typeof calendarData>>, slug: string) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MINTEX Expo//Event//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${slug}@mintex-expo`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(c.start)}`,
    `DTEND:${stamp(c.end)}`,
    `SUMMARY:${esc(c.title)}`,
    `LOCATION:${esc(c.location)}`,
    `DESCRIPTION:${esc(c.details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug || "event"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ─── Countdown card (slim glass, right of the hero text) ─────────────────────
function progressPct(cd: Countdown | null, totalDays: number) {
  if (!cd) return 0;
  if (cd.state === "COMPLETED") return 100;
  if (cd.state === "LIVE") return Math.min(100, (cd.liveDay / totalDays) * 100);
  const left = cd.days + cd.hours / 24;
  return Math.max(0, Math.min(100, (1 - left / RUN_UP_DAYS) * 100));
}

const pad = (n: number) => String(n).padStart(2, "0");

function CountdownNumbers({ cd }: { cd: Countdown | null }) {
  const units = [
    { label: "Days", long: "days", value: cd ? String(cd.days) : "–" },
    { label: "Hrs", long: "hours", value: cd ? pad(cd.hours) : "–" },
    { label: "Min", long: "minutes", value: cd ? pad(cd.minutes) : "–" },
    { label: "Sec", long: "seconds", value: cd ? pad(cd.seconds) : "–" },
  ];
  return (
    // The visible numbers tick every second; screen readers get one stable sentence instead
    <>
      <p className="sr-only">
        {cd ? `Opens in ${cd.days} days and ${cd.hours} hours` : "Opening soon"}
      </p>
      <div className="flex items-start justify-between" aria-hidden="true">
        {units.map((u, i) => (
          <div key={u.label} className="flex items-start">
            {i > 0 && <span className="mr-2 text-[22px] leading-[30px] text-golden-bright/60 sm:mr-3">:</span>}
            <div className="flex min-w-[2.75rem] flex-col items-center gap-0.5">
              <span className="text-[30px] font-extrabold leading-none tabular-nums">{u.value}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">{u.label}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function CalendarMenu({ event }: { event: OverviewEvent }) {
  const data = calendarData(event);
  if (!data) return null;
  const itemClass = "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-semibold";
  const logo = (bg: string, text: string) => (
    <span
      aria-hidden="true"
      className="flex size-7 items-center justify-center rounded-md text-[11px] font-extrabold text-white"
      style={{ background: bg }}
    >
      {text}
    </span>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Add to calendar"
        title="Add to calendar"
        className="flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-golden-bright/80 bg-golden-bright/10 text-golden-bright transition-colors hover:bg-golden-bright/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright data-[state=open]:bg-golden-bright/25"
      >
        <CalendarPlus className="size-[18px]" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" sideOffset={8} className="z-[1002] min-w-60 rounded-xl p-1.5">
        <DropdownMenuLabel className="text-xs font-semibold text-slate-500">
          Add {dateRange(event.start_date, event.end_date)} to
        </DropdownMenuLabel>
        <DropdownMenuItem asChild className={itemClass}>
          <a href={googleUrl(data)} target="_blank" rel="noopener noreferrer">
            {logo("#1a73e8", "G")}Google Calendar
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemClass}>
          <a href={outlookUrl(data)} target="_blank" rel="noopener noreferrer">
            {logo("#0f6cbd", "O")}Outlook
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem className={itemClass} onSelect={() => downloadIcs(data, event.slug)}>
          {logo("#052B40", ".ics")}Apple / other (.ics file)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PulseDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-golden-bright opacity-75 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-golden-bright" />
    </span>
  );
}

const smallLink =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-bold text-golden-bright hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright rounded";

/** Small see-through card: countdown before, "Live now" during, thank-you after. */
export function HeroCountdownCard() {
  const { data } = useGetPublicEventOverviewQuery();
  const overview = data?.data;
  const event = overview?.event;
  const cd = useEventCountdown(overview?.countdown?.target_datetime, overview?.countdown?.end_datetime);
  if (!event?.start_date) return null;

  const totalDays = daysBetween(event.start_date, event.end_date);
  const pct = progressPct(cd, totalDays);
  const state = cd?.state ?? "UPCOMING";
  const dates = dateRange(event.start_date, event.end_date);
  const heading =
    state === "LIVE" ? "Live now" : state === "COMPLETED" ? "Thank you for attending" : "Opens in";

  return (
    <aside
      aria-label={`${event.title}: ${heading.toLowerCase()}`}
      className="flex w-full max-w-[340px] flex-col gap-3 rounded-[18px] border border-white/20 bg-white/[0.08] px-[18px] py-4 backdrop-blur-md md:w-[300px] md:max-w-none"
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-golden-bright">
        {state !== "COMPLETED" && <PulseDot />}
        {heading}
      </div>

      {state === "UPCOMING" && <CountdownNumbers cd={cd} />}
      {state === "LIVE" && (
        <p className="text-[30px] font-extrabold leading-none">
          Day {cd?.liveDay} <span className="text-lg font-bold text-white/75">of {totalDays}</span>
        </p>
      )}
      {state === "COMPLETED" && <p className="text-xl font-bold leading-snug">{event.title}</p>}

      <div className="h-[3px] rounded-full bg-white/15" aria-hidden="true">
        <span className="block h-full rounded-full bg-golden-bright transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-semibold text-white/90">{dates}</span>
        {state === "UPCOMING" && <CalendarMenu event={event} />}
        {state === "LIVE" && (
          <Link href="/event" className={smallLink}>
            Programme <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
        {state === "COMPLETED" && (
          <Link href="/gallery" className={smallLink}>
            Highlights <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </aside>
  );
}

// ─── News ticker ─────────────────────────────────────────────────────────────
type TickerItem = { tag: string; text: string; href?: string };

/** Admin announcements (Website › News Bar) come first, then the automatic items. */
function useTickerItems(): TickerItem[] {
  const locale = useLocale();
  const { data: news } = useGetPublicNewsAnnouncementsQuery();
  const announcements: TickerItem[] = (news?.data ?? []).map((a) => {
    const am = locale === "am";
    return {
      tag: (am ? a.tag_am || a.tag_en : a.tag_en || a.tag_am) || (am ? "ዜና" : "News"),
      text: (am ? a.text_am || a.text_en : a.text_en) ?? "",
      href: a.link_url || undefined,
    };
  });
  return [...announcements, ...useAutomaticItems()];
}

function useAutomaticItems(): TickerItem[] {
  const { data } = useGetPublicEventOverviewQuery();
  const { data: cards = [] } = useGetPublicRegistrationCardsQuery();
  const overview = data?.data;
  const event = overview?.event;
  const cd = useEventCountdown(overview?.countdown?.target_datetime, overview?.countdown?.end_datetime);
  if (!event) return [];

  if (cd?.state === "COMPLETED") {
    return [
      { tag: "Thank you", text: `${event.title} has ended. Thank you to every exhibitor, speaker and visitor`, href: "/gallery" },
      { tag: "Gallery", text: "See photos from this year's expo", href: "/gallery" },
      { tag: "Previous", text: "Browse past editions and sessions", href: "/browse-events" },
    ];
  }

  const items: TickerItem[] = [];
  const openCards = cards.filter((c) => c.availability?.is_open);
  if (openCards.some((c) => c.slug !== SPONSOR_CARD)) {
    items.push({ tag: "Open", text: "Registration is open. Choose your pass", href: "/register" });
  }
  if (event.is_company_registration_open) {
    items.push({ tag: "Open", text: "Exhibitor registration is open. Book your booth", href: "/floor-plan" });
  }
  if (event.is_sponsorship_open || openCards.some((c) => c.slug === SPONSOR_CARD)) {
    items.push({ tag: "Sponsor", text: "Sponsorship packages are available", href: "/sponsor" });
  }
  for (const d of overview?.days ?? []) {
    const when = day(d.date, { day: "numeric", month: "short" });
    const label = d.theme && d.theme !== d.title ? `${d.title}: ${d.theme}` : d.title;
    items.push({ tag: `Day ${d.day_number}`, text: [label, when].filter(Boolean).join(" · "), href: "/event" });
  }
  const venue = [event.venue, event.address].filter(Boolean).join(", ");
  if (venue) items.push({ tag: "Venue", text: venue, href: "/help" });
  return items;
}

const tickerLink =
  "flex items-center gap-2.5 rounded px-6 py-1 text-[15px] text-white/95 hover:text-golden-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright";

export function HeroTicker() {
  const items = useTickerItems();
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;

  // ~7 seconds per item keeps the reading speed steady whatever the item count
  const duration = `${Math.max(30, items.length * 7)}s`;
  const renderSet = (hidden: boolean) =>
    items.map((it, i) => (
      <li key={`${hidden ? "b" : "a"}-${i}`} aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
        {it.href?.startsWith("/") ? (
          <Link href={it.href} tabIndex={hidden ? -1 : undefined} className={tickerLink}>
            <TickerTag>{it.tag}</TickerTag>
            {it.text}
          </Link>
        ) : it.href ? (
          <a href={it.href} target="_blank" rel="noopener noreferrer" tabIndex={hidden ? -1 : undefined} className={tickerLink}>
            <TickerTag>{it.tag}</TickerTag>
            {it.text}
          </a>
        ) : (
          <span className="flex items-center gap-2.5 px-6 text-[15px] text-white/95">
            <TickerTag>{it.tag}</TickerTag>
            {it.text}
          </span>
        )}
        <span className="text-[10px] text-golden-bright/60" aria-hidden="true">
          ◆
        </span>
      </li>
    ));

  return (
    <div
      role="region"
      aria-label="Latest updates"
      className="relative z-10 flex h-14 items-stretch border-t border-golden-bright/35 bg-[#031E2D]"
    >
      <div className="relative z-10 flex shrink-0 items-center gap-2 bg-golden-bright pl-4 pr-3 text-[13px] font-extrabold uppercase tracking-[0.12em] text-[#052B40] sm:pl-6">
        <span className="size-2 rounded-full bg-[#052B40] motion-safe:animate-pulse" aria-hidden="true" />
        Latest
        {/* Arrow tip */}
        <span
          aria-hidden="true"
          className="absolute -right-3.5 top-0 h-0 w-0 border-y-[28px] border-l-[14px] border-y-transparent border-l-golden-bright"
        />
      </div>
      <div className="hero-ticker min-w-0 flex-1 overflow-hidden pl-5" data-paused={paused || undefined}>
        <ul className="hero-ticker-track flex h-full w-max items-center" style={{ animationDuration: duration }}>
          {renderSet(false)}
          {renderSet(true)}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play updates" : "Pause updates"}
        className="hero-ticker-toggle flex w-12 shrink-0 items-center justify-center border-l border-white/15 text-white/85 hover:text-golden-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-golden-bright"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}

function TickerTag({ children }: { children: string }) {
  return (
    <span className="rounded bg-golden-bright/15 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-golden-bright">
      {children}
    </span>
  );
}
