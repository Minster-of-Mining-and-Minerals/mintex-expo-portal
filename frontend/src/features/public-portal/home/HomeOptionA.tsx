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
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Pause,
  Play,
  Users,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { useBranding } from "@/providers/BrandingProvider";
import { HERO_TITLE_CLASS, type HeroTitleSize, toTitleSize } from "./heroTitleSize";
import { useGetPublicHeroSlidesQuery, type HeroSlide } from "@/redux/api/heroSlidesApi";
import { PastRegistrationHomeLink } from "@/features/public-portal/PastRegistrationHomeLink";
import { getFileUrl } from "@/utils/fileUrl";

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
        primary: { label: t("actions.browseEvents"), href: "/browse-events" },
        secondary: { label: t("actions.checkEvent"), href: "/login" },
      },
    ];
  }, [data, locale, branding, t]);

  const intervalMs = Math.max(4, data?.data?.interval_seconds ?? 6) * 1000;
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const count = slides.length;
  // Stays valid when the slide list shrinks (e.g. slides load and replace the fallback)
  const active = index < count ? index : 0;
  const current = slides[active];
  const playing = count > 1 && !userPaused && !reducedMotion;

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
    if (userPaused || reducedMotion) v.pause();
    else v.play().catch(() => undefined);
  }, [userPaused, reducedMotion, active]);

  const buttonBase =
    "inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Home page highlights"
      className="relative flex min-h-[640px] items-end overflow-hidden bg-[#052B40] text-white md:min-h-[780px]"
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

      {/* Slide text */}
      <div
        key={current.key}
        aria-roledescription="slide"
        aria-label={`${active + 1} of ${count}`}
        className="relative mx-auto grid w-full max-w-[1280px] items-end gap-10 px-4 pb-32 pt-[calc(var(--public-nav-h)+4rem)] sm:px-6 md:grid-cols-2 md:gap-12 md:pb-36"
      >
        <div className="flex flex-col items-start gap-5">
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
        </div>
        <div className="flex flex-col gap-6 md:pb-2">
          {current.description && (
            <p className="text-base leading-relaxed text-white/90 sm:text-lg">{current.description}</p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
            <PastRegistrationHomeLink />
          </div>
        </div>
      </div>

      {/* Controls (only with more than one slide) */}
      {count > 1 && (
        <div className="absolute inset-x-0 bottom-8">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-4 px-4 sm:px-6">
            <div className="flex gap-2">
              {slides.map((s, k) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => go(k)}
                  aria-label={`Go to slide ${k + 1}`}
                  aria-current={k === active ? "true" : undefined}
                  className="flex h-6 w-10 items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright sm:w-14"
                >
                  <span
                    className={`block h-1 w-full rounded-full transition-colors ${
                      k === active ? "bg-golden-bright" : "bg-white/35"
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-sm tabular-nums text-white/85">
              {active + 1} / {count}
            </span>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => go(active - 1)}
                aria-label="Previous slide"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => go(active + 1)}
                aria-label="Next slide"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-golden-bright text-[#052B40] transition-colors hover:bg-golden-bright/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Intro band ──────────────────────────────────────────────────────────────
export function IntroBand() {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto grid max-w-[1280px] gap-10 md:grid-cols-2 md:gap-12">
        <h2 className="text-4xl font-bold leading-[1.05] text-[#052B40] sm:text-5xl">
          From the ground to global markets
        </h2>
        <div className="flex flex-col gap-5 text-lg leading-relaxed text-slate-700">
          <p>
            MINTEX Ethiopia is the country&apos;s foremost platform for the mining and minerals sector —
            connecting global investors, technology providers, and government stakeholders to drive
            sustainable development of Ethiopia&apos;s rich mineral resources.
          </p>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 self-start border-b-2 border-golden-deep pb-1 font-bold text-primary hover:text-primary/80"
          >
            Discover MINTEX <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Tagline band ────────────────────────────────────────────────────────────
const TAGLINES = [
  "Where investors meet Ethiopia’s mineral wealth",
  "Where industry leaders share what’s next",
  "Where partnerships become projects",
];

export function TaglineBand() {
  return (
    <section className="border-y border-border bg-slate-50 px-4 py-16 sm:px-6">
      <ol className="mx-auto grid max-w-[1280px] gap-8 md:grid-cols-3">
        {TAGLINES.map((line, i) => (
          <li key={line} className="flex items-baseline gap-4">
            <span className="text-sm font-bold tabular-nums text-golden-deep">0{i + 1}</span>
            <span className="text-2xl font-semibold leading-snug text-[#052B40]">{line}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ─── Numbers band ────────────────────────────────────────────────────────────
const STATS = [
  { value: "500+", label: "Exhibitors" },
  { value: "10,000+", label: "Visitors" },
  { value: "200+", label: "Executives" },
  { value: "50+", label: "Sponsors" },
  { value: "100+", label: "Companies" },
  { value: "$2B+", label: "Transaction volume" },
];

export function NumbersBand() {
  return (
    <section className="relative overflow-hidden bg-[#052B40] px-4 py-20 text-white sm:px-6 md:py-24">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,196,104,0.9)_1px,transparent_1.5px)] [background-size:18px_18px]"
      />
      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-12">
        <h2 className="max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
          MINTEX in numbers: the people and partnerships behind Ethiopia&apos;s mining sector
        </h2>
        <dl className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col border-t-2 border-golden-bright pt-4">
              <dt className="order-2 text-white/80">{s.label}</dt>
              <dd className="text-3xl font-bold tabular-nums sm:text-4xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ─── Pillars (why attend) ────────────────────────────────────────────────────
const PILLARS = [
  {
    Icon: Handshake,
    tag: "01 · Network",
    title: "Network & Connect",
    detail: "Meet key stakeholders, investors, and partners from across the global mining industry in one venue.",
  },
  {
    Icon: Users,
    tag: "02 · Learn",
    title: "Industry Leaders",
    detail: "Hear from world-class speakers and panelists bringing cutting-edge insights on mining technologies.",
  },
  {
    Icon: Briefcase,
    tag: "03 · Invest",
    title: "Business Opportunities",
    detail: "Discover investment opportunities, forge new partnerships, and explore Ethiopia's vast mineral wealth.",
  },
];

export function PillarsSection() {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-sm font-semibold text-golden-deep">Why attend</span>
            <h2 className="mt-2 text-3xl font-bold text-[#052B40] sm:text-4xl">Three reasons to be in the room</h2>
          </div>
          <Link
            href="/about"
            className="border-b-2 border-golden-deep pb-1 font-bold text-primary hover:text-primary/80"
          >
            Why attend MINTEX →
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map(({ Icon, tag, title, detail }) => (
            <div key={title} className="flex flex-col gap-3.5 rounded-xl border border-border bg-slate-50 p-7">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-golden-deep">{tag}</span>
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-semibold text-[#052B40]">{title}</h3>
              <p className="leading-relaxed text-slate-600">{detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Participate (who MINTEX is for) ─────────────────────────────────────────
const AUDIENCES = [
  { title: "Visitors", text: "Book your pass and plan the sessions you want to attend.", cta: "Register", href: "/register" },
  { title: "Exhibitors", text: "Reserve exhibition space and present your company to the sector.", cta: "See the floor plan", href: "/floor-plan" },
  { title: "Sponsors", text: "Choose a sponsorship package and put your brand in front of the industry.", cta: "Sponsorship packages", href: "/sponsor" },
  { title: "Speakers", text: "Meet the keynote speakers, panelists, and moderators.", cta: "View speakers", href: "/speakers" },
];

export function ParticipateSection() {
  return (
    <section className="bg-slate-50 px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
        <div>
          <span className="text-sm font-semibold text-golden-deep">Participate</span>
          <h2 className="mt-2 text-3xl font-bold text-[#052B40] sm:text-4xl">Your place at MINTEX</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a) => (
            <Link
              key={a.title}
              href={a.href}
              className="flex flex-col gap-3 rounded-xl border border-border bg-white p-7 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="text-xl font-bold text-[#052B40]">{a.title}</span>
              <span className="leading-relaxed text-slate-600">{a.text}</span>
              <span className="mt-auto pt-2 font-bold text-primary">{a.cta} →</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Feature bands ───────────────────────────────────────────────────────────
const FEATURES = [
  {
    eyebrow: "Exhibition",
    title: "Find your booth before you arrive",
    text: "Browse exhibition areas and booths on the interactive floor plan.",
    cta: "Open floor plan",
    href: "/floor-plan",
    img: "/mintex/mining-trucks.jpg",
    alt: "Mining haul trucks being loaded at a quarry face",
    imgPosition: "object-center",
  },
  {
    eyebrow: "Previous editions",
    title: "Explore previous events",
    text: "See the sessions, speakers, and highlights from earlier MINTEX editions.",
    cta: "Browse events",
    href: "/browse-events",
    img: "/mintex/hands.jpg",
    alt: "Hands holding gold nuggets",
    imgPosition: "object-[70%_center]",
  },
];

export function FeatureBands() {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 md:py-24">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-16">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="grid items-center gap-10 md:grid-cols-2 md:gap-12">
            <div className={`flex flex-col gap-4 ${i % 2 === 1 ? "md:order-2" : ""}`}>
              <span className="text-[13px] font-bold text-golden-deep">{f.eyebrow}</span>
              <h3 className="text-3xl font-bold leading-tight text-[#052B40] sm:text-4xl">{f.title}</h3>
              <p className="text-lg leading-relaxed text-slate-600">{f.text}</p>
              <Link
                href={f.href}
                className="inline-flex h-12 items-center self-start rounded-md bg-primary px-6 font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {f.cta}
              </Link>
            </div>
            <div className="h-64 overflow-hidden rounded-xl sm:h-80">
              <img src={f.img} alt={f.alt} loading="lazy" className={`h-full w-full object-cover ${f.imgPosition}`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Partners ────────────────────────────────────────────────────────────────
const PARTNERS = [
  { tier: "Platinum", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Platinum+1" },
  { tier: "Platinum", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Platinum+2" },
  { tier: "Gold", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Gold+1" },
  { tier: "Gold", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Gold+2" },
  { tier: "Silver", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Silver+1" },
  { tier: "Silver", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Silver+2" },
];

export function PartnersGrid() {
  return (
    <section className="border-t border-border bg-slate-50 px-4 py-16 sm:px-6">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-[#052B40] sm:text-3xl">Partners &amp; sponsors</h2>
          <Link href="/sponsor" className="font-bold text-primary hover:text-primary/80">
            Become a sponsor →
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {PARTNERS.map((p, i) => (
            <li
              key={i}
              className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-white p-3"
            >
              <img src={p.logo} alt={`${p.tier} partner logo`} loading="lazy" className="h-12 w-full object-contain" />
              <span className="text-[11px] font-medium text-slate-500">{p.tier}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ─── Closing band ────────────────────────────────────────────────────────────
export function ClosingBand() {
  return (
    <section className="relative overflow-hidden bg-[#052B40] px-4 py-24 text-white sm:px-6 md:py-28">
      <img
        src="/mintex/hands.jpg"
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#052B40]/85" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
        <h2 className="text-4xl font-bold leading-tight sm:text-5xl">Be part of MINTEX Ethiopia</h2>
        <p className="text-lg text-white/90">
          Register as a visitor, exhibit, or sponsor and meet the people shaping Ethiopia&apos;s mining sector.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register"
            className="inline-flex h-12 items-center justify-center rounded-md bg-golden-bright px-8 font-bold text-[#052B40] transition-colors hover:bg-golden-bright/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Register now
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-12 items-center justify-center rounded-md border-2 border-white/75 px-8 font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright"
          >
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────
const FOOTER_COLUMNS = [
  {
    title: "About",
    links: [
      { label: "About MINTEX", href: "/about" },
      { label: "Gallery", href: "/gallery" },
      { label: "Help & Contact", href: "/help" },
    ],
  },
  {
    title: "The Expo",
    links: [
      { label: "Event overview", href: "/event" },
      { label: "Speakers", href: "/speakers" },
      { label: "Exhibitors", href: "/exhibitors" },
      { label: "Floor plan", href: "/floor-plan" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#031E2D] px-4 pb-8 pt-16 text-white/85 sm:px-6">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
              <img src="/mintex/logo.png" alt="MINTEX Ethiopia" className="h-11 w-11 object-contain" />
            </span>
            <span className="font-semibold text-white">Ministry of Mines · የማዕድን ሚኒስቴር</span>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5">
              <span className="font-semibold text-golden-bright">{col.title}</span>
              {col.links.map((l) => (
                <Link key={l.href} href={l.href} className="text-white/85 hover:text-white hover:underline">
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-golden-bright">Stay informed</span>
            <label htmlFor="footer-email" className="text-sm">
              Don&apos;t miss our future updates. Subscribe to our newsletter.
            </label>
            <div className="flex gap-2">
              <input
                id="footer-email"
                type="email"
                placeholder="you@company.com"
                className="h-11 min-w-0 flex-1 rounded-md border border-white/30 bg-white/10 px-3 text-base text-white placeholder:text-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright md:text-sm"
              />
              <button
                type="button"
                className="h-11 rounded-md bg-golden-bright px-4 font-bold text-[#052B40] transition-colors hover:bg-golden-bright/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/15 pt-5 text-sm text-white/70">
          © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
