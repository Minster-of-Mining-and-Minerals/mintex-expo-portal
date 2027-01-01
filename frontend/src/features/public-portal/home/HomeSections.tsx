"use client";

/**
 * Home page sections added in the Dec 2026 rebuild (order modelled on large mining
 * events: key facts → how to prepare → who takes part → what happens → who you'll hear).
 * Every section reads live data and hides itself when there is nothing real to show.
 */

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, MapPin, Play, Plus } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { useGetPublicEventOverviewQuery, useGetPublicExhibitorsQuery, useGetPublicSpeakersQuery } from "@/redux/api/eventManagementApi";
import { useGetPublicRegistrationCardsQuery } from "@/redux/api/registrationApi";
import { useEventCountdown } from "@/features/public-portal/event/useEventCountdown";
import { SpeakerPhoto, SpeakerProfileDialog } from "@/features/public-portal/event/speakerUi";
import type { CompanyExhibitionProfileItem, SpeakerItem } from "@/redux/types/eventManagement";
import { toFileSrc } from "@/utils/fileUrl";
import { mediaSrc, ordinal, usePastEditions } from "@/app/[locale]/(public)/gallery/editions";
import { FAQ_AUDIENCES, useGetPublicSponsorsQuery, type FaqAudience, type PublicSponsorTier } from "@/redux/api/websiteApi";
import { AUDIENCE_LABELS, FaqAnswer, useFaqVars, usePublicFaqs } from "@/features/public-portal/faq/faqContent";
import { useGetPublicSponsorshipLevelsQuery } from "@/redux/api/sponsorshipApi";

const SPONSOR_CARD = "sponsor-registration";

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

const btn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2";

// ─── Event bar: dates, venue, status and the two main actions ──────────────────
export function EventBar() {
  const { data } = useGetPublicEventOverviewQuery();
  const { data: cards = [] } = useGetPublicRegistrationCardsQuery();
  const overview = data?.data;
  const event = overview?.event;
  const cd = useEventCountdown(overview?.countdown?.target_datetime, overview?.countdown?.end_datetime);
  if (!event) return null;

  const openCards = cards.filter((c) => c.availability?.is_open);
  const canRegister = openCards.some((c) => c.slug !== SPONSOR_CARD);
  const canSponsor = openCards.some((c) => c.slug === SPONSOR_CARD) || Boolean(event.is_sponsorship_open);
  const where = event.venue || event.location;

  let status: string | null = null;
  if (cd?.state === "UPCOMING") {
    status = cd.days > 0 ? `${cd.days} ${cd.days === 1 ? "day" : "days"} to go` : "Opens today";
  } else if (cd?.state === "LIVE") {
    status = `Happening now · day ${cd.liveDay}`;
  } else if (cd?.state === "COMPLETED") {
    status = `${event.title} has ended`;
  }

  return (
    <section aria-label="Event details" className="border-b border-white/10 bg-[#031E2D] px-4 py-6 text-white sm:px-6">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <dl className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
          {event.start_date && (
            <div className="flex items-center gap-2.5">
              <dt className="sr-only">Dates</dt>
              <CalendarDays className="size-5 shrink-0 text-golden-bright" aria-hidden="true" />
              <dd className="font-semibold">{dateRange(event.start_date, event.end_date)}</dd>
            </div>
          )}
          {where && (
            <div className="flex items-center gap-2.5">
              <dt className="sr-only">Venue</dt>
              <MapPin className="size-5 shrink-0 text-golden-bright" aria-hidden="true" />
              <dd className="font-semibold">{where}</dd>
            </div>
          )}
          {status && (
            <div className="flex items-center">
              <dt className="sr-only">Status</dt>
              <dd
                className={`rounded-full px-3 py-1 text-sm font-bold ${
                  cd?.state === "COMPLETED" ? "bg-white/10 text-white/85" : "bg-golden-bright text-[#052B40]"
                }`}
              >
                {status}
              </dd>
            </div>
          )}
        </dl>
        <div className="flex flex-col gap-3 sm:flex-row">
          {canRegister && (
            <Link href="/register" className={`${btn} bg-golden-bright text-[#052B40] hover:bg-golden-bright/90 focus-visible:ring-white`}>
              Register now
            </Link>
          )}
          {canSponsor && (
            <Link href="/sponsor" className={`${btn} border-2 border-white/60 text-white hover:bg-white/10 focus-visible:ring-golden-bright`}>
              Become a sponsor
            </Link>
          )}
          {!canRegister && !canSponsor && (
            <Link href="/gallery" className={`${btn} border-2 border-white/60 text-white hover:bg-white/10 focus-visible:ring-golden-bright`}>
              See the highlights
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Take part: registration cards + the four steps (design T1) ───────────────
// Merges the former "Before you come" and "Who takes part" sections. Cards are the live
// registration cards; with none published, only the steps strip is shown.
const STEPS: { title: string; cta?: string; href?: string }[] = [
  { title: "Register" },
  { title: "Plan your days", cta: "See the programme", href: "/event" },
  { title: "Find exhibitors", cta: "Open the floor plan", href: "/floor-plan" },
  { title: "Bring your badge", cta: "Read the FAQ", href: "/help" },
];

const AVAILABILITY_LABEL: Record<string, string> = {
  OPEN: "Open",
  COMING_SOON: "Opening soon",
  CLOSED: "Closed",
  FULL: "Full",
};
const AVAILABILITY_STYLE: Record<string, string> = {
  OPEN: "bg-green-100 text-green-800 before:bg-green-600",
  COMING_SOON: "bg-amber-100 text-amber-900 before:bg-amber-500",
  CLOSED: "bg-slate-200 text-slate-700 before:bg-slate-500",
  FULL: "bg-slate-200 text-slate-700 before:bg-slate-500",
};

export function TakePartSection() {
  const { data: cards = [], isLoading } = useGetPublicRegistrationCardsQuery();
  const hasCards = isLoading || cards.length > 0;

  return (
    <section aria-labelledby="takepart-title" className="bg-slate-50 px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col">
        <div className="mb-11 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="flex max-w-2xl flex-col gap-3.5">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-deep before:h-0.5 before:w-7 before:bg-golden-bright">
              Take part
            </span>
            <h2 id="takepart-title" className="text-[32px] font-extrabold leading-[1.08] tracking-tight text-[#052B40] sm:text-[44px]">
              {hasCards ? "Choose how you join MINTEX" : "How to take part"}
            </h2>
            <p className="text-lg leading-relaxed text-slate-600">
              {hasCards
                ? "Each option has its own short form. Pick one and you are four steps from the exhibition floor."
                : "Four steps from sign-up to the exhibition floor."}
            </p>
          </div>
        </div>

        {isLoading ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-64 animate-pulse rounded-[20px] bg-slate-200/70 motion-reduce:animate-none" />
            ))}
          </ul>
        ) : cards.length > 0 ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => {
              const status = c.availability?.status ?? "OPEN";
              return (
                <li key={c.id} className="flex">
                  <Link
                    href={c.slug === SPONSOR_CARD ? "/sponsor" : `/register?card=${c.slug}`}
                    className="group flex w-full flex-col gap-3.5 rounded-[20px] border border-slate-200 bg-white p-7 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#073A55]/35 hover:shadow-[0_18px_40px_-22px_rgba(3,30,45,0.35)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-[#052B40] text-golden-bright">
                        <DynamicIcon name={c.icon || "User"} className="size-6" />
                      </span>
                      {c.availability && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold before:size-1.5 before:rounded-full ${AVAILABILITY_STYLE[status] ?? AVAILABILITY_STYLE.CLOSED}`}
                        >
                          {AVAILABILITY_LABEL[status] ?? c.availability.label}
                        </span>
                      )}
                    </span>
                    <span className="text-2xl font-extrabold text-[#052B40]">{c.title}</span>
                    {c.short_description && <span className="leading-relaxed text-slate-600">{c.short_description}</span>}
                    <span className="mt-auto inline-flex items-center gap-2 pt-2.5 font-bold text-[#073A55]">
                      Register as {c.title.toLowerCase()}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className={`${hasCards ? "mt-7" : ""} grid grid-cols-1 items-center gap-6 rounded-[20px] border border-slate-200 bg-white px-7 py-6 sm:grid-cols-2 lg:grid-cols-[auto_repeat(4,minmax(0,1fr))]`}>
          <h3 className="text-[13px] font-extrabold uppercase tracking-[0.12em] text-golden-deep sm:col-span-2 lg:col-span-1 lg:border-r lg:border-slate-200 lg:pr-6">
            How it works
          </h3>
          <ol className="contents">
            {STEPS.map(({ title, cta, href }, i) => (
              <li key={title} className="flex items-center gap-3">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-golden-bright text-sm font-extrabold tabular-nums text-[#052B40]">
                  {i + 1}
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-bold text-[#052B40]">
                    <span className="sr-only">Step {i + 1}: </span>
                    {title}
                  </span>
                  {href ? (
                    <Link href={href} className="text-[13px] font-semibold text-[#073A55] underline underline-offset-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {cta}
                    </Link>
                  ) : (
                    <span className="text-[13px] text-slate-600">{hasCards ? "Pick an option above" : "Choose a registration type"}</span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// ─── The MINTEX experience (design E2 · 2×2 grid, video loops) ────────────────
// Modelled on Mining Indaba's "Experience" section. Each card shows a live figure from the
// published event's overview stats; a figure is left out when its count is zero.
// Backgrounds are short muted loops cut from the MINTEX 2022 footage (/mintex/video).

/** Muted background loop: loads and plays only while on screen; poster only for reduced motion. */
/** Built-in loop by name (/mintex/video/{name}.webm|mp4|jpg), or an uploaded file via src/poster. */
function LoopVideo({ name, src, poster, className }: { name?: string; src?: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className={className}
      poster={src ? poster : `/mintex/video/${name}.jpg`}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    >
      {src ? (
        <source src={src} type={/\.webm($|\?)/i.test(src) ? "video/webm" : "video/mp4"} />
      ) : (
        <>
          <source src={`/mintex/video/${name}.webm`} type="video/webm" />
          <source src={`/mintex/video/${name}.mp4`} type="video/mp4" />
        </>
      )}
    </video>
  );
}
type ExperienceStats = { totalDays?: number; totalPrograms?: number; totalSpeakers?: number; totalExhibitors?: number };
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

const EXPERIENCE: { video: string; title: string; text: string; cta: string; href: string; figure: (s: ExperienceStats) => string | null }[] = [
  {
    video: "sec-conference",
    title: "A world-class conference programme",
    text: "Keynotes, investment forums and policy roundtables on Ethiopia’s mineral sector, day by day.",
    cta: "View the programme",
    href: "/event",
    figure: (s) =>
      [s.totalDays ? plural(s.totalDays, "day") : null, s.totalPrograms ? plural(s.totalPrograms, "session") : null]
        .filter(Boolean)
        .join(" · ") || null,
  },
  {
    video: "sec-speakers",
    title: "Voices that shape the sector",
    text: "Ministers, investors and industry leaders share where Ethiopian mining is heading.",
    cta: "View speakers",
    href: "/speakers",
    figure: (s) => (s.totalSpeakers ? plural(s.totalSpeakers, "speaker") : null),
  },
  {
    video: "sec-meetings",
    title: "A week of business meetings",
    text: "One-to-one B2B matchmaking between investors, operators, buyers and suppliers.",
    cta: "Register to take part",
    href: "/register",
    figure: () => "B2B matchmaking",
  },
  {
    video: "sec-exhibition",
    title: "The exhibition floor",
    text: "Companies from across the mining value chain, from exploration and equipment to processing.",
    cta: "View exhibitors",
    href: "/exhibitors",
    figure: (s) => (s.totalExhibitors ? plural(s.totalExhibitors, "exhibitor") : null),
  },
];

export function ExperienceSection() {
  const { data } = useGetPublicEventOverviewQuery();
  const stats: ExperienceStats = data?.data?.stats ?? {};

  return (
    <section aria-labelledby="experience-title" className="bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
        <div className="flex max-w-[720px] flex-col gap-3.5">
          <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-deep before:h-0.5 before:w-7 before:bg-golden-bright">
            The MINTEX experience
          </span>
          <h2 id="experience-title" className="text-[32px] font-extrabold leading-[1.08] tracking-tight text-[#052B40] sm:text-[44px]">
            Everything the sector needs, in one place
          </h2>
          <p className="text-lg leading-relaxed text-slate-600">Four reasons the mining community meets at MINTEX every year.</p>
        </div>

        <ul className="grid gap-5 md:grid-cols-2">
          {EXPERIENCE.map(({ video, title, text, cta, href, figure }) => {
            const fig = figure(stats);
            return (
              <li key={title} className="flex">
                <Link
                  href={href}
                  className="group relative isolate flex min-h-[360px] w-full flex-col justify-end overflow-hidden rounded-3xl p-6 text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2 sm:min-h-[440px] sm:p-8"
                >
                  <LoopVideo
                    name={video}
                    className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(3,30,45,0.97)_0%,rgba(3,30,45,0.88)_38%,rgba(5,43,64,0.4)_68%,rgba(5,43,64,0.08)_100%)]"
                  />
                  {fig && (
                    <span className="absolute left-6 top-6 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[13px] font-extrabold text-[#052B40] before:size-1.5 before:rounded-full before:bg-green-600">
                      {fig}
                    </span>
                  )}
                  <span className="mb-2.5 max-w-[22ch] text-[26px] font-extrabold leading-[1.15] sm:text-[28px]">{title}</span>
                  <span className="mb-5 max-w-[46ch] leading-relaxed text-white/85">{text}</span>
                  <span className="inline-flex items-center gap-2 font-bold text-golden-bright">
                    {cta}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ─── Meet the speakers (design S1 · navy headshot grid) ───────────────────────
// Modelled on Mining Indaba's "Meet the Ministers" grid. Shows up to 8 active speakers,
// featured first, then the admin display order; a card opens the same profile dialog as
// the Speakers page. Hidden when no speakers are published.
const SPEAKERS_SHOWN = 8;

export function FeaturedSpeakers() {
  const { data } = useGetPublicSpeakersQuery();
  const [open, setOpen] = useState<SpeakerItem | null>(null);
  const active = (data?.data ?? []).filter((s) => s.status !== "INACTIVE");
  if (active.length === 0) return null;
  const speakers = [...active]
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || (a.display_order ?? 0) - (b.display_order ?? 0))
    .slice(0, SPEAKERS_SHOWN);

  return (
    <section aria-labelledby="featured-title" className="bg-[#052B40] px-4 py-20 text-white sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-11">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="flex max-w-[720px] flex-col gap-3.5">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-bright before:h-0.5 before:w-7 before:bg-golden-bright">
              Speakers
            </span>
            <h2 id="featured-title" className="text-[32px] font-extrabold leading-[1.08] tracking-tight sm:text-[44px]">
              Meet the speakers confirmed for MINTEX
            </h2>
            <span className="inline-flex items-center gap-2 text-[15px] font-bold text-white/80">
              <span aria-hidden="true" className="size-2 rounded-full bg-green-500 shadow-[0_0_0_4px_rgba(34,197,94,0.2)]" />
              {active.length} confirmed {active.length === 1 ? "speaker" : "speakers"}
            </span>
          </div>
          <Link
            href="/speakers"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-golden-bright px-[22px] font-bold text-[#052B40] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
          >
            View all speakers
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-4">
          {speakers.map((s) => {
            const role = [s.job_title, s.organization].filter(Boolean).join(", ");
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setOpen(s)}
                  aria-haspopup="dialog"
                  className="group flex w-full flex-col gap-3.5 rounded-[20px] text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-4 focus-visible:ring-offset-[#052B40]"
                >
                  <span className="relative block overflow-hidden rounded-[20px]">
                    <SpeakerPhoto
                      speaker={s}
                      dark
                      className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                    {s.category && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-golden-bright px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#052B40]">
                        {s.category}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-base font-bold leading-snug group-hover:underline group-hover:underline-offset-4 sm:text-[19px]">{s.name}</span>
                    {role && <span className="text-sm leading-relaxed text-white/80 sm:text-[15px]">{role}</span>}
                    {s.country && (
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/70">
                        <MapPin className="size-3.5 text-golden-bright" aria-hidden="true" />
                        {s.country}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <SpeakerProfileDialog speaker={open} onClose={() => setOpen(null)} />
    </section>
  );
}

// ─── Exhibitors: logo plaques gliding over a faint contour-map texture (design M4W) ───
const PLAQUES_PER_COPY = 8; // short lists are repeated so the moving row never shows a gap

const companyInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => w && !/^(ltd|plc|the|and|of|&)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Plaque({ exhibitor, hidden }: { exhibitor: CompanyExhibitionProfileItem; hidden?: boolean }) {
  const logo = toFileSrc(exhibitor.logo_url);
  return (
    <Link
      href={`/exhibitors?q=${encodeURIComponent(exhibitor.company_name)}`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className="group flex w-[210px] flex-none flex-col gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#073A55] focus-visible:ring-offset-4 sm:w-[270px]"
    >
      <span className="relative grid h-[120px] place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-[0_1px_2px_rgba(5,43,64,0.04),0_14px_34px_-20px_rgba(5,43,64,0.28)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_1px_2px_rgba(5,43,64,0.04),0_22px_40px_-20px_rgba(5,43,64,0.38)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 sm:h-[150px]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-golden-deep via-golden-bright to-golden-deep" />
        {exhibitor.is_featured && (
          <span className="absolute right-3 top-3 text-[10px] font-extrabold uppercase tracking-[0.1em] text-golden-deep">Featured</span>
        )}
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={hidden ? "" : `${exhibitor.company_name} logo`} loading="lazy" className="max-h-[42px] w-auto max-w-full object-contain sm:max-h-14" />
        ) : (
          <span aria-hidden="true" className="grid size-14 place-items-center rounded-xl bg-[#052B40] text-lg font-extrabold tracking-wide text-golden-bright sm:size-16 sm:text-xl">
            {companyInitials(exhibitor.company_name)}
          </span>
        )}
      </span>
      <span className="truncate px-1 text-center text-xs font-semibold text-slate-500 group-hover:text-[#052B40]">{exhibitor.company_name}</span>
    </Link>
  );
}

function ContourLines() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full fill-none stroke-[#8B6A0E]/[0.13] [stroke-width:1.1]">
      {Array.from({ length: 11 }, (_, k) => (
        <path key={k} d={`M-40 ${60 + k * 34} C 260 ${20 + k * 34}, 420 ${140 + k * 30}, 720 ${90 + k * 34} S 1180 ${10 + k * 36}, 1480 ${80 + k * 32}`} />
      ))}
    </svg>
  );
}

export function ExhibitorPlaques() {
  const { data } = useGetPublicExhibitorsQuery();
  const all = data?.data ?? [];
  if (all.length === 0) return null;
  const list = [...all].sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.company_name.localeCompare(b.company_name));
  const repeats = Math.ceil(PLAQUES_PER_COPY / list.length);
  // Two identical halves scroll by 50%; only the very first run is announced and focusable.
  const runs = Array.from({ length: repeats * 2 }, (_, r) => r);

  return (
    <section aria-labelledby="exhibitors-title" className="relative overflow-hidden border-t border-slate-100 bg-white py-[72px] md:py-20">
      <ContourLines />
      <div className="relative mx-auto mb-8 flex max-w-[1280px] flex-wrap items-end justify-between gap-x-8 gap-y-4 px-4 sm:px-6">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-deep">
            Exhibitors · {all.length} {all.length === 1 ? "company" : "companies"}
          </span>
          <h2 id="exhibitors-title" className="text-[28px] font-extrabold leading-tight tracking-tight text-[#052B40]">
            Meet the companies exhibiting
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/exhibitors"
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-[#052B40] px-5 text-[15px] font-bold text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2"
          >
            View all exhibitors
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          </Link>
          <Link
            href="/reserve"
            className="inline-flex h-11 items-center rounded-full border-2 border-[#052B40] px-5 text-[15px] font-bold text-[#052B40] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2"
          >
            Book a booth
          </Link>
        </div>
      </div>

      <div className="exhibitor-plaques relative overflow-hidden py-1.5 [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]">
        <ul className="exhibitor-plaques-track flex w-max">
          {runs.map((r) =>
            list.map((x) => (
              <li key={`${r}-${x.id}`} aria-hidden={r > 0 || undefined} className="pr-[22px]">
                <Plaque exhibitor={x} hidden={r > 0} />
              </li>
            )),
          )}
        </ul>
      </div>
    </section>
  );
}

// ─── Previous editions: highlights video in a gold frame, key figures, one photo per edition (design Z7) ───
const DEFAULT_INTRO =
  "MINTEX has brought Ethiopia's mining sector together with investors, technology providers and government. Relive the opening ceremony and browse photos from every edition.";

export function PreviousEditions() {
  const { data } = useGetPublicEventOverviewQuery();
  const { chronological: editions, editionLabel, settings, isLoading } = usePastEditions();
  if (isLoading || editions.length === 0) return null;

  const first = editions[0].id;
  const latestPast = Number(editions[editions.length - 1].id);
  const currentYear = Number(data?.data?.event?.start_date?.slice(0, 4));
  const showNext = Number.isFinite(currentYear) && currentYear > latestPast;
  const videoSrc = mediaSrc(settings?.video_url);
  const watchUrl = settings?.watch_url || null;
  const watchLabel = settings?.watch_label || "Watch the video";
  const watchNote = watchUrl && /youtu\.?be/i.test(watchUrl) ? "Full video on YouTube" : "Opens in a new tab";

  const facts = [
    { value: String(editions.length), label: `${editions.length === 1 ? "edition" : "editions"} since ${first}` },
    ...(settings?.figure_value && settings.figure_label ? [{ value: settings.figure_value, label: settings.figure_label }] : []),
    ...(showNext ? [{ value: String(currentYear), label: `the ${ordinal(editions.length + 1)} edition` }] : []),
  ];

  return (
    <section aria-labelledby="previous-title" className="border-t border-slate-100 bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="relative pb-5 pl-5 sm:pb-6 sm:pl-6">
            <span aria-hidden="true" className="absolute bottom-0 left-0 h-3/4 w-[70%] rounded-[28px] bg-gradient-to-br from-golden-bright to-golden-deep opacity-90" />
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-[#031E2D] shadow-[0_30px_60px_-30px_rgba(5,43,64,0.5)]">
              <LoopVideo
                {...(videoSrc ? { src: videoSrc, poster: mediaSrc(settings?.poster_url) } : { name: "highlights" })}
                className="absolute inset-0 size-full object-cover"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#031E2D]/55 to-transparent to-45%" />
              {watchUrl && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 left-3 right-3 inline-flex items-center gap-3 rounded-full bg-white/95 py-2 pl-2 pr-5 text-[#052B40] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright sm:bottom-[18px] sm:left-[18px] sm:right-auto"
              >
                <span aria-hidden="true" className="grid size-[42px] shrink-0 place-items-center rounded-full bg-golden-bright">
                  <Play className="size-[18px] fill-current" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-bold">{watchLabel}</span>
                  <span className="text-xs font-semibold text-slate-500">
                    {watchNote}
                    {watchNote !== "Opens in a new tab" && <span className="sr-only"> (opens in a new tab)</span>}
                  </span>
                </span>
              </a>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-deep before:h-0.5 before:w-7 before:bg-golden-bright">
              Previous editions
            </span>
            <h2 id="previous-title" className="text-[32px] font-extrabold leading-[1.08] tracking-tight text-[#052B40] sm:text-[44px]">
              {editions.length} editions of MINTEX, and growing
            </h2>
            <p className="text-lg leading-relaxed text-slate-600">
              {settings?.intro_text || `Since ${first}, ${DEFAULT_INTRO}`}
            </p>
            <dl className={`grid border-y border-slate-200 ${facts.length === 3 ? "sm:grid-cols-3" : facts.length === 2 ? "sm:grid-cols-2" : ""}`}>
              {facts.map((f, i) => (
                <div key={f.label} className={`flex flex-col-reverse py-4 ${i > 0 ? "border-t border-slate-200 sm:border-l sm:border-t-0 sm:pl-5" : ""}`}>
                  {/* Label first for screen readers, shown under the figure. */}
                  <dt className="text-[13px] font-semibold text-slate-500">{f.label}</dt>
                  <dd className="text-[30px] font-extrabold leading-tight text-[#052B40]">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/gallery"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#052B40] px-[22px] font-bold text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2"
              >
                Open the gallery
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
              </Link>
              <Link
                href="/browse-events"
                className="inline-flex h-12 items-center rounded-full border-2 border-[#052B40] px-[22px] font-bold text-[#052B40] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2"
              >
                Browse past events
              </Link>
            </div>
          </div>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {/* The four most recent editions */}
          {editions.slice(-4).map((e) => (
            <li key={e.id}>
              <Link
                href={`/gallery/${e.id}`}
                className="group relative isolate block aspect-[4/3] overflow-hidden rounded-2xl text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2"
              >
                {e.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.images[0]} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-500 group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                )}
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#031E2D]/85 to-transparent to-60%" />
                <span className="absolute bottom-3 left-3.5 flex flex-col">
                  <span className="text-xl font-extrabold leading-tight">{e.id}</span>
                  <span className="text-xs font-semibold text-white/85">
                    {editionLabel(e.id)} · Photos <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ─── Sponsors: one endless row of equal white plaques on navy, plan on a corner ribbon (design W8) ───
// Approved sponsors come from GET /public/sponsorship/sponsors (already in plan order);
// prices and places left come from the public sponsorship levels.
const SPONSORS_PER_COPY = 8;
const RIBBON_TONES: Record<string, string> = {
  platinum: "bg-gradient-to-r from-[#052B40] to-[#0B4F6C] text-[#E6EEF3]",
  gold: "bg-gradient-to-r from-[#D9B350] to-[#F5DC95] text-[#4A3606]",
  silver: "bg-gradient-to-r from-[#CBD5E1] to-[#F1F5F9] text-[#334155]",
  bronze: "bg-gradient-to-r from-[#E2BFA0] to-[#F8EADD] text-[#6B3410]",
};
const DEFAULT_RIBBON = "bg-gradient-to-r from-[#073A55] to-[#0B4F6C] text-white";

function ribbonTone(level: PublicSponsorTier["level"]) {
  const key = `${level.color_scheme ?? ""} ${level.slug ?? ""} ${level.name ?? ""}`.toLowerCase();
  const match = Object.keys(RIBBON_TONES).find((k) => key.includes(k));
  return { tone: match ? RIBBON_TONES[match] : DEFAULT_RIBBON, isTop: match === "platinum" };
}

function sponsorLabel(levelName: string) {
  return /sponsor/i.test(levelName) ? levelName : `${levelName} sponsor`;
}

type SponsorCard = PublicSponsorTier["sponsors"][number] & { ribbon: string; tone: string; isTop: boolean };

function SponsorPlaque({ sponsor, hidden }: { sponsor: SponsorCard; hidden: boolean }) {
  const logo = toFileSrc(sponsor.logo_url);
  const site = sponsor.website && /^https?:\/\//i.test(sponsor.website) ? sponsor.website : null;
  const cls = `relative grid h-[120px] w-[260px] place-items-center overflow-hidden rounded-2xl bg-white pl-4 pr-[70px] transition-[transform,box-shadow] duration-200 sm:h-[140px] sm:w-[300px] sm:pl-6 sm:pr-16 ${
    sponsor.isTop ? "ring-2 ring-golden-bright/60" : ""
  } ${site ? "hover:-translate-y-[3px] hover:shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40] motion-reduce:transition-none motion-reduce:hover:translate-y-0" : ""}`;
  const inner = (
    <>
      <span
        aria-hidden="true"
        className={`absolute right-[-50px] top-[30px] w-[200px] rotate-45 py-1.5 text-center text-[9.5px] font-extrabold uppercase tracking-[0.12em] whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,0.18)] ${sponsor.tone}`}
      >
        {sponsor.ribbon}
      </span>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" loading="lazy" className="h-8 w-auto max-w-full object-contain sm:h-12" />
      ) : (
        <span className="line-clamp-2 text-center text-base font-bold leading-snug text-[#052B40]">{sponsor.name}</span>
      )}
    </>
  );
  const label = `${sponsor.name}, ${sponsor.ribbon}`;

  if (site) {
    return (
      <a href={site} target="_blank" rel="noopener noreferrer" tabIndex={hidden ? -1 : undefined} aria-label={`${label} (opens in a new tab)`} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <div className={cls} role={hidden ? undefined : "img"} aria-label={hidden ? undefined : label}>
      {inner}
    </div>
  );
}

export function SponsorRibbons() {
  const { data, isLoading } = useGetPublicSponsorsQuery();
  const { data: levels = [] } = useGetPublicSponsorshipLevelsQuery();

  const cards: SponsorCard[] = (data?.data ?? []).flatMap((tier) => {
    const { tone, isTop } = ribbonTone(tier.level);
    const ribbon = sponsorLabel(tier.level.name);
    return tier.sponsors.map((s) => ({ ...s, ribbon, tone, isTop }));
  });

  // "Packages from ETB 300,000 · Gold: 1 place left"
  const open = levels.filter((l) => l.availability?.is_open !== false && Number(l.amount) > 0);
  const cheapest = open.reduce<(typeof open)[number] | null>((m, l) => (!m || Number(l.amount) < Number(m.amount) ? l : m), null);
  const scarce = open.filter((l) => {
    const left = l.availability?.remaining_capacity;
    return typeof left === "number" && left > 0 && left <= 2;
  });
  const salesLine = [
    cheapest ? `Packages from ${cheapest.currency || "ETB"} ${Number(cheapest.amount).toLocaleString("en-US")}` : null,
    ...scarce.map((l) => `${l.name}: ${l.availability!.remaining_capacity} ${l.availability!.remaining_capacity === 1 ? "place" : "places"} left`),
  ]
    .filter(Boolean)
    .join(" · ");

  if (isLoading) return null;

  const repeats = cards.length ? Math.ceil(SPONSORS_PER_COPY / cards.length) : 0;
  const runs = Array.from({ length: repeats * 2 }, (_, r) => r);

  return (
    <section aria-labelledby="sponsors-title" className="relative overflow-hidden bg-[#052B40] py-20 text-white md:py-24">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_60%_at_50%_0%,rgba(232,196,104,0.15),transparent_70%)]" />
      <div className="relative mx-auto mb-10 flex max-w-[1280px] flex-col items-center gap-4 px-4 text-center sm:px-6">
        <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-bright before:h-0.5 before:w-7 before:bg-golden-bright">
          Sponsors &amp; partners
        </span>
        <h2 id="sponsors-title" className="max-w-[720px] text-[32px] font-extrabold leading-[1.08] tracking-tight sm:text-[44px]">
          {cards.length ? "The companies backing MINTEX" : "Sponsorship packages are open"}
        </h2>
        <p className="max-w-[640px] text-lg leading-relaxed text-white/75">
          {cards.length
            ? "Thank you to the organisations making MINTEX possible."
            : "Put your company in front of ministers, investors and mining operators. Confirmed sponsors are shown here."}
        </p>
      </div>

      {cards.length > 0 && (
        <div className="sponsor-ribbons relative overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
          <ul className="sponsor-ribbons-track flex w-max">
            {runs.map((r) =>
              cards.map((s) => (
                <li key={`${r}-${s.id}`} aria-hidden={r > 0 || undefined} className="pr-[18px]">
                  <SponsorPlaque sponsor={s} hidden={r > 0} />
                </li>
              )),
            )}
          </ul>
        </div>
      )}

      <div className={`relative mx-auto flex max-w-[1280px] flex-col items-center gap-3.5 px-4 text-center sm:px-6 ${cards.length ? "mt-12" : "-mt-2"}`}>
        {salesLine && <p className="text-white/75">{salesLine}</p>}
        <Link
          href="/sponsor"
          className="group inline-flex h-12 items-center gap-2 rounded-full bg-golden-bright px-[22px] font-extrabold text-[#052B40] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40]"
        >
          {cards.length ? "Become a sponsor" : "See sponsorship packages"}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

// ─── FAQs: questions filtered by audience tabs + a "Register now" card (design Q3) ───
// Questions come from Website › FAQs (only those marked "Show on home page").
type FaqTab = "all" | FaqAudience;

export function HomeFaqs() {
  const { faqs } = usePublicFaqs();
  const vars = useFaqVars();
  const [tab, setTab] = useState<FaqTab>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const list = faqs.filter((f) => f.show_on_home);
  if (list.length === 0) return null;

  const present = FAQ_AUDIENCES.filter((a) => list.some((f) => f.audiences.includes(a)));
  const tabs: FaqTab[] = present.length > 1 ? ["all", ...present] : [];
  const shown = tab === "all" ? list : list.filter((f) => f.audiences.includes(tab));
  const activeOpen = openId ?? shown[0]?.faq_id ?? null;

  const choose = (t: FaqTab) => {
    setTab(t);
    setOpenId(null);
  };
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + tabs.length) % tabs.length;
    choose(tabs[n]);
    tabRefs.current[n]?.focus();
  };

  return (
    <section aria-labelledby="faqs-title" className="border-t border-slate-100 bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="flex flex-col gap-3.5">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-deep before:h-0.5 before:w-7 before:bg-golden-bright">
              FAQs
            </span>
            <h2 id="faqs-title" className="text-[32px] font-extrabold leading-[1.08] tracking-tight text-[#052B40] sm:text-[44px]">
              Got a question?
            </h2>
          </div>
          {tabs.length > 0 && (
            <div role="tablist" aria-label="Show questions for" className="flex max-w-full gap-1.5 overflow-x-auto rounded-full bg-slate-100 p-[5px]">
              {tabs.map((t, i) => (
                <button
                  key={t}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`faq-tab-${t}`}
                  aria-selected={tab === t}
                  aria-controls="faq-tabpanel"
                  tabIndex={tab === t ? 0 : -1}
                  onClick={() => choose(t)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`whitespace-nowrap rounded-full px-[18px] py-2.5 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright motion-reduce:transition-none ${
                    tab === t ? "bg-[#052B40] text-white" : "text-slate-700 hover:bg-white"
                  }`}
                >
                  {t === "all" ? "All" : AUDIENCE_LABELS[t]}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div id="faq-tabpanel" {...(tabs.length ? { role: "tabpanel", "aria-labelledby": `faq-tab-${tab}` } : {})}>
            {shown.map((f) => {
              const open = activeOpen === f.faq_id;
              return (
                <div key={f.faq_id} className="border-b border-slate-200">
                  <h3>
                    <button
                      type="button"
                      id={`hfaq-q-${f.faq_id}`}
                      aria-expanded={open}
                      aria-controls={`hfaq-a-${f.faq_id}`}
                      onClick={() => setOpenId(open ? "" : f.faq_id)}
                      className="flex w-full items-center justify-between gap-4 rounded-lg px-1 py-5 text-left text-lg font-bold text-[#052B40] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright"
                    >
                      {f.question}
                      <span
                        aria-hidden="true"
                        className={`grid size-[34px] shrink-0 place-items-center rounded-full transition-[transform,background-color] duration-300 motion-reduce:transition-none ${
                          open ? "rotate-45 bg-golden-bright" : "bg-slate-100"
                        }`}
                      >
                        <Plus className="size-4" strokeWidth={2.4} />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`hfaq-a-${f.faq_id}`}
                    role="region"
                    aria-labelledby={`hfaq-q-${f.faq_id}`}
                    hidden={!open}
                  >
                    <FaqAnswer text={f.answer} vars={vars} className="pb-6 pl-1 pr-12 text-base leading-[1.7] text-slate-600" />
                  </div>
                </div>
              );
            })}
            <p className="mt-6 text-slate-600">
              More answers on the{" "}
              <Link href="/help" className="font-bold text-[#052B40] underline underline-offset-4">
                Help page
              </Link>
              .
            </p>
          </div>

          <aside className="relative flex flex-col gap-3 overflow-hidden rounded-[22px] bg-[#052B40] p-[26px] text-white lg:sticky lg:top-24">
            <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[radial-gradient(circle,rgba(232,196,104,0.35),transparent_70%)]" />
            <h3 className="text-[19px] font-bold">Ready to take part?</h3>
            <p className="leading-relaxed text-white/80">
              Choose visitor, exhibitor or media and fill in one short form. You get a reference number straight away.
            </p>
            <Link
              href="/register"
              className="group mt-1.5 inline-flex h-12 items-center gap-2 self-start rounded-full bg-golden-bright px-[22px] font-extrabold text-[#052B40] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40]"
            >
              Register now
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
