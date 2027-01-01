"use client";

/**
 * Public home page, design "Option A · FMF-inspired, Statement".
 * Hero: admin-managed slideshow (image or video slides, EN/AM texts, two buttons each)
 * from Settings › Branding › Home page hero. Falls back to one slide built from the
 * Branding texts when no slides are active (or the API is unavailable).
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Handshake,
  ListChecks,
  Mic,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { useBranding } from "@/providers/BrandingProvider";
import { HERO_TITLE_CLASS, type HeroTitleSize, toTitleSize } from "./heroTitleSize";
import { useGetPublicHeroSlidesQuery, type HeroSlide } from "@/redux/api/heroSlidesApi";
import { getFileUrl } from "@/utils/fileUrl";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";
import { eventVenueText, formatDay } from "@/features/public-portal/faq/faqContent";
import { HeroCountdownCard, HeroTicker } from "./HeroEventBar";

/** Fallback hero media when no slides are active. */
const DEFAULT_HERO_IMAGE = "/mintex/hands.jpg";

// ─── Smart link: internal paths use the locale-aware Link, others open in a new tab ──
function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

// ─── Hero slideshow ──────────────────────────────────────────────────────────
type ViewSlide = {
  key: string;
  type: "IMAGE" | "VIDEO";
  src: string;
  badge: string;
  title: string;
  titleSize: HeroTitleSize;
  highlight: string;
  description: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
};

function pick(locale: string, en?: string | null, am?: string | null) {
  const first = locale === "am" ? am : en;
  const second = locale === "am" ? en : am;
  return (first ?? "").trim() || (second ?? "").trim();
}

function toViewSlide(s: HeroSlide, locale: string): ViewSlide {
  const button = (label: string, url: string | null) =>
    label && url ? { label, href: url } : undefined;
  return {
    key: s.slide_id,
    type: s.media_type,
    src: getFileUrl(s.media_file_path ?? ""),
    badge: pick(locale, s.badge_en, s.badge_am),
    title: pick(locale, s.title_en, s.title_am),
    titleSize: toTitleSize(s.title_size),
    highlight: pick(locale, s.highlight_en, s.highlight_am),
    description: pick(locale, s.description_en, s.description_am),
    primary: button(pick(locale, s.primary_label_en, s.primary_label_am), s.primary_url),
    secondary: button(pick(locale, s.secondary_label_en, s.secondary_label_am), s.secondary_url),
  };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function HeroSlideshow() {
  const t = useTranslations("HomePage");
  const locale = useLocale();
  const branding = useBranding();
  const { data } = useGetPublicHeroSlidesQuery();
  const reducedMotion = usePrefersReducedMotion();

  const slides = useMemo<ViewSlide[]>(() => {
    const fromApi = (data?.data?.slides ?? []).map((s) => toViewSlide(s, locale)).filter((s) => s.src);
    if (fromApi.length) return fromApi;
    // Fallback: one slide from the Branding texts (previous hero content)
    const badge = (locale === "am" ? branding.heroBadgeAm : branding.heroBadgeEn)?.trim() || t("badge");
    const title = (locale === "am" ? branding.systemNameAm : branding.systemNameEn)?.trim() || t("heading.line1");
    const highlight = (locale === "am" ? branding.heroTaglineAm : branding.heroTaglineEn)?.trim() || t("heading.line2");
    const description =
      (locale === "am" ? branding.heroDescriptionAm : branding.heroDescriptionEn)?.trim() || t("description");
    return [
      {
        key: "fallback",
        type: "IMAGE",
        src: branding.heroImageSrc || DEFAULT_HERO_IMAGE,
        badge,
        title,
        titleSize: "LG",
        highlight,
        description,
        primary: { label: t("actions.register"), href: "/register" },
        secondary: { label: t("actions.sponsor"), href: "/sponsor" },
      },
    ];
  }, [data, locale, branding, t]);

  const intervalMs = Math.max(4, data?.data?.interval_seconds ?? 6) * 1000;
  const [index, setIndex] = useState(0);
  // No visible controls: the slideshow pauses while the pointer or keyboard focus is in the hero
  const [hoverPaused, setHoverPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const count = slides.length;
  // Stays valid when the slide list shrinks (e.g. slides load and replace the fallback)
  const active = index < count ? index : 0;
  const current = slides[active];
  const playing = count > 1 && !hoverPaused && !reducedMotion;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  // Images advance on a timer; videos advance when they end
  useEffect(() => {
    if (!playing || current?.type !== "IMAGE") return;
    const id = window.setTimeout(() => go(active + 1), intervalMs);
    return () => window.clearTimeout(id);
  }, [playing, current?.type, active, intervalMs, go]);

  // Pause / resume the active video with the slideshow
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (hoverPaused || reducedMotion) v.pause();
    else v.play().catch(() => undefined);
  }, [hoverPaused, reducedMotion, active]);

  const buttonBase =
    "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2";

  return (
    <section
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHoverPaused(false);
      }}
      aria-roledescription="carousel"
      aria-label="Home page highlights"
      className="relative flex min-h-[640px] flex-col overflow-hidden bg-[#052B40] pt-[var(--public-nav-h)] text-white md:min-h-[820px]"
    >
      {/* Media layers: images crossfade; only the active video is mounted */}
      {slides.map((s, k) =>
        s.type === "IMAGE" ? (
          <img
            key={s.key}
            src={s.src}
            alt=""
            aria-hidden={k !== active}
            className={`absolute inset-0 h-full w-full object-cover object-[60%_center] transition-opacity duration-700 ${
              k === active ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : k === active ? (
          <video
            key={s.key}
            ref={videoRef}
            src={s.src}
            autoPlay={!reducedMotion}
            muted
            playsInline
            loop={count === 1}
            onEnded={() => playing && go(active + 1)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,43,64,0.96)_0%,rgba(5,43,64,0.72)_45%,rgba(5,43,64,0.30)_100%)]"
      />

      {/* Slide text on the left; the countdown card stays put while slides change */}
      <div className="relative mx-auto grid w-full max-w-[1280px] flex-1 content-end items-end gap-8 px-4 pb-12 pt-16 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12 md:pb-14 md:pt-24">
        <div
          key={current.key}
          aria-roledescription="slide"
          aria-label={`${active + 1} of ${count}`}
          className="flex flex-col items-start gap-5"
        >
          {current.badge && (
            <span className="inline-flex items-center gap-2.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-golden-bright" aria-hidden="true" />
              {current.badge}
            </span>
          )}
          <h1 className={`${HERO_TITLE_CLASS[current.titleSize]} font-bold leading-[1.05] tracking-tight`}>
            {current.title}
            {current.highlight && (
              <>
                {" "}
                <span className="text-golden-bright">{current.highlight}</span>
              </>
            )}
          </h1>
          {current.description && (
            <p className="max-w-[560px] text-base leading-relaxed text-white/90 sm:text-lg">{current.description}</p>
          )}
          <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            {current.primary && (
              <SmartLink
                href={current.primary.href}
                className={`${buttonBase} bg-golden-bright text-[#052B40] hover:bg-golden-bright/90 focus-visible:ring-white`}
              >
                {current.primary.label}
              </SmartLink>
            )}
            {current.secondary && (
              <SmartLink
                href={current.secondary.href}
                className={`${buttonBase} border-2 border-white/75 text-white hover:bg-white/10 focus-visible:ring-golden-bright`}
              >
                {current.secondary.label}
              </SmartLink>
            )}
          </div>
        </div>
        <HeroCountdownCard />
      </div>

      {/* Moving news bar along the bottom */}
      <HeroTicker />
    </section>
  );
}

// ─── About + live numbers (design "I1") ──────────────────────────────────────
// Intro text on the left, live counts from the published event as icon tiles on the
// right (GET /public/event-portal/overview), over a soft photo that fades to white
// behind the text. Zero counts are left out; with no counts the tiles are hidden.
const ABOUT_IMAGE = "/mintex/about-highlands.jpg";

/** Grid shape per number of tiles; the first tile is the tall navy one when it fits. */
const TILE_GRID: Record<number, { grid: string; tall: boolean }> = {
  1: { grid: "lg:grid-cols-1", tall: false },
  2: { grid: "lg:grid-cols-2", tall: false },
  3: { grid: "lg:grid-cols-2", tall: true },
  4: { grid: "lg:grid-cols-2", tall: false },
  5: { grid: "lg:grid-cols-3", tall: true },
  6: { grid: "lg:grid-cols-3", tall: false },
};

export function AboutSection() {
  const locale = useLocale();
  const { data } = useGetPublicEventOverviewQuery();
  const overview = data?.data;
  const stats = overview?.stats;

  const items: { value: number; label: string; Icon: LucideIcon }[] = stats
    ? [
        { value: stats.totalDays, label: "Event days", Icon: CalendarDays },
        { value: stats.totalPrograms, label: "Sessions", Icon: ListChecks },
        { value: stats.totalSpeakers, label: "Speakers", Icon: Mic },
        { value: stats.totalExhibitors, label: "Exhibitors", Icon: Building2 },
        { value: stats.totalSponsors ?? 0, label: "Sponsors", Icon: Handshake },
        { value: stats.totalRegistered ?? 0, label: "Registered participants", Icon: Users },
      ].filter((s) => Number(s.value) > 0)
    : [];
  const shape = TILE_GRID[items.length];
  const fmt = new Intl.NumberFormat(locale === "am" ? "am-ET" : "en-US");

  return (
    <section aria-labelledby="about-title" className="relative overflow-hidden bg-white">
      {/* Photo, faded to white on the left (top on phones) so the text stays crisp */}
      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-[center_55%]" style={{ backgroundImage: `url(${ABOUT_IMAGE})` }} />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,#fff_0%,rgba(255,255,255,0.92)_45%,rgba(255,255,255,0.6)_100%)] lg:bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,0.96)_38%,rgba(255,255,255,0.55)_70%,rgba(255,255,255,0.25)_100%)]"
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white to-transparent" />

      <div className="relative mx-auto max-w-[1280px] px-4 pt-20 sm:px-6 md:pt-24">
        <div className={`grid gap-10 ${items.length ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16" : ""}`}>
          <div className="flex flex-col gap-6">
            <h2 id="about-title" className="text-4xl font-bold leading-[1.05] text-[#052B40] sm:text-5xl">
              From the ground to global markets
            </h2>
            <p className="max-w-[600px] text-lg leading-relaxed text-slate-700">
              MINTEX Ethiopia is the country&apos;s foremost platform for the mining and minerals sector,
              connecting global investors, technology providers and government stakeholders to drive
              sustainable development of Ethiopia&apos;s rich mineral resources.
            </p>
            <Link
              href="/about"
              className="inline-flex min-h-11 items-center gap-2 self-start border-b-2 border-golden-deep font-bold text-primary hover:text-primary/80"
            >
              Discover MINTEX <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {items.length > 0 && shape && (
            <dl className={`grid grid-cols-2 content-start gap-3 ${shape.grid}`}>
              {items.map(({ value, label, Icon }, i) => {
                const lead = i === 0;
                const tall = lead && shape.tall;
                return (
                  <div
                    key={label}
                    className={`flex flex-col gap-3.5 rounded-2xl p-5 ${
                      lead
                        ? `col-span-2 justify-between bg-[#052B40] text-white lg:col-span-1 ${tall ? "lg:row-span-2" : ""}`
                        : "bg-white/80 shadow-[0_10px_30px_-18px_rgba(5,43,64,0.45)] backdrop-blur-md"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-11 items-center justify-center rounded-xl ${
                        lead ? "bg-golden-bright/15 text-golden-bright" : "bg-amber-50 text-golden-deep"
                      }`}
                    >
                      <Icon className="size-[22px]" />
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <dt className={`order-2 text-sm font-medium ${lead ? "text-white/80" : "text-slate-600"}`}>{label}</dt>
                      <dd
                        className={`font-extrabold leading-none tabular-nums ${
                          lead ? `text-golden-bright ${tall ? "text-5xl lg:text-7xl" : "text-5xl"}` : "text-4xl text-[#052B40]"
                        }`}
                      >
                        {fmt.format(value)}
                      </dd>
                    </div>
                  </div>
                );
              })}
            </dl>
          )}
        </div>

        {items.length > 0 ? (
          <p className="mt-16 flex items-center gap-2 border-t border-slate-200/80 py-6 text-[13px] font-semibold text-slate-600 md:mt-20">
            <span aria-hidden="true" className="size-2 rounded-full bg-green-600 shadow-[0_0_0_4px_rgba(22,163,74,0.15)]" />
            Live figures{overview?.event?.title ? ` for ${overview.event.title}` : ""}
          </p>
        ) : (
          <div className="pb-20 md:pb-24" />
        )}
      </div>
    </section>
  );
}

// ─── Closing band ────────────────────────────────────────────────────────────
// Current band (hands photo, wording, buttons) framed by gold corner brackets over faint
// gold contour lines, with the event dates and venue under the buttons (design K6).
const CORNER = "pointer-events-none absolute size-9 border-golden-bright sm:size-11";

/** "1–9 January 2027" (same month), "28 January – 2 February 2027", or one day. */
function eventDateRange(start?: string | null, end?: string | null, locale = "en") {
  if (!start) return null;
  const s = start.slice(0, 10);
  const e = (end || start).slice(0, 10);
  const full = formatDay(e, locale, { day: "numeric", month: "long", year: "numeric" });
  if (!full) return null;
  if (s === e) return full;
  const sameMonth = s.slice(0, 7) === e.slice(0, 7);
  const first = formatDay(s, locale, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" });
  return sameMonth ? `${first}–${full}` : `${first} – ${full}`;
}

export function ClosingBand() {
  const locale = useLocale();
  const { data } = useGetPublicEventOverviewQuery();
  const event = data?.data?.event;
  const when = eventDateRange(event?.start_date, event?.end_date, locale);
  const where = eventVenueText(event?.venue, event?.location);
  const details = [when, where].filter(Boolean).join(" · ");

  return (
    <section aria-labelledby="closing-title" className="relative overflow-hidden bg-[#052B40] px-4 py-20 text-white sm:px-6 md:py-24">
      <img
        src="/mintex/hands.jpg"
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#052B40]/85" />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 460"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 size-full fill-none stroke-golden-bright/[0.14] [stroke-width:1.1]"
      >
        {Array.from({ length: 12 }, (_, k) => (
          <path key={k} d={`M-40 ${60 + k * 34} C 260 ${20 + k * 34}, 420 ${140 + k * 30}, 720 ${90 + k * 34} S 1180 ${10 + k * 36}, 1480 ${80 + k * 32}`} />
        ))}
      </svg>

      <div className="relative mx-auto max-w-[900px] px-5 py-12 sm:px-10 sm:py-16">
        <span aria-hidden="true" className={`${CORNER} left-0 top-0 rounded-tl-[14px] border-l-2 border-t-2`} />
        <span aria-hidden="true" className={`${CORNER} right-0 top-0 rounded-tr-[14px] border-r-2 border-t-2`} />
        <span aria-hidden="true" className={`${CORNER} bottom-0 left-0 rounded-bl-[14px] border-b-2 border-l-2`} />
        <span aria-hidden="true" className={`${CORNER} bottom-0 right-0 rounded-br-[14px] border-b-2 border-r-2`} />

        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <h2 id="closing-title" className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Be part of MINTEX Ethiopia
          </h2>
          <p className="text-lg leading-relaxed text-white/90">
            Register as a visitor, exhibit, or sponsor and meet the people shaping Ethiopia&apos;s mining sector.
          </p>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="group inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-golden-bright px-[26px] font-extrabold text-[#052B40] transition-colors hover:bg-[#F0D07D] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40]"
            >
              Register now
              <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
            </Link>
            <Link
              href="/help"
              className="inline-flex h-[52px] items-center justify-center rounded-full border-2 border-white/70 px-6 font-extrabold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-golden-bright focus-visible:ring-offset-2 focus-visible:ring-offset-[#052B40]"
            >
              Contact us
            </Link>
          </div>
          {details && <p className="text-[15px] text-white/75">{details}</p>}
        </div>
      </div>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────
/** Shared with every public page: see components/layout/site-footer.tsx */
export { SiteFooter } from "@/components/layout/site-footer";
