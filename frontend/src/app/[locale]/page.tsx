"use client";

import { useState, useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import PublicHeader from "@/components/layout/public-header";
import { BrandedArea, useBranding } from "@/providers/BrandingProvider";
import { PastRegistrationHomeLink } from "@/features/public-portal/PastRegistrationHomeLink";
import { useGetPublicRegistrationCardsQuery } from "@/redux/api/registrationApi";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { Loader2 } from "lucide-react";

// ─── Inline SVG icons ────────────────────────────────────────────────────────
const ArrowRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);
const ArrowUpRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h10v10M7 17 17 7" />
  </svg>
);
const HandshakeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l2 2a1 1 0 1 0 3-3m3-1l2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88" />
  </svg>
);
const UsersIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87" />
    <circle cx={9} cy={7} r={4} strokeWidth={2} />
  </svg>
);
const BriefcaseIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    <rect width={20} height={14} x={2} y={6} rx={2} strokeWidth={2} />
  </svg>
);

// ─── Section: Hero ───────────────────────────────────────────────────────────
/** Default hero background (the photo used in the chosen design). */
const DEFAULT_HERO_IMAGE = "/mintex/hands.jpg";

function HeroSection() {
  const t = useTranslations("HomePage");
  const locale = useLocale();
  const branding = useBranding();
  // Uploaded image from Settings › Branding, else the default photo from the design.
  const heroImage = branding.heroImageSrc || DEFAULT_HERO_IMAGE;

  const badge =
    (locale === "am" ? branding.heroBadgeAm : branding.heroBadgeEn)?.trim() ||
    t("badge");
  const titleLine1 =
    (locale === "am" ? branding.systemNameAm : branding.systemNameEn)?.trim() ||
    t("heading.line1");
  const titleLine2 =
    (locale === "am" ? branding.heroTaglineAm : branding.heroTaglineEn)?.trim() ||
    t("heading.line2");
  const description =
    (
      locale === "am"
        ? branding.heroDescriptionAm
        : branding.heroDescriptionEn
    )?.trim() || t("description");

  return (
    <section className="w-full bg-white relative z-20">
      {/* Decorative Background Blobs */}

      {heroImage ? (
        /* Hero with admin-uploaded background photo (design option A):
           full photo, navy shade on the left so white text stays readable. */
        <div className="relative overflow-hidden bg-sidebar text-white">
          <img
            src={heroImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
          />
          {/* Phones: even shade over the whole photo (text covers most of it) */}
          <div aria-hidden="true" className="absolute inset-0 bg-[rgba(7,58,85,0.82)] md:hidden" />
          {/* Tablet / desktop: navy on the left fading out to the right */}
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(7,58,85,0.92)_0%,rgba(7,58,85,0.72)_48%,rgba(7,58,85,0.10)_100%)] md:block"
          />

          <div className="relative z-10 mx-auto flex min-h-[520px] w-full max-w-[1200px] items-center px-4 py-16 sm:px-8 sm:py-24 md:min-h-[640px] md:py-32">
            <div className="flex max-w-[640px] flex-col items-start gap-6 text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/10 px-4 py-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-golden-bright opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-golden-bright" />
                </span>
                <span className="text-sm font-medium text-white">{badge}</span>
              </div>

              {/* Title */}
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-[76px]">
                {titleLine1.length > 6 ? (
                  <>
                    {titleLine1.slice(0, 3)}
                    <span className="text-golden-bright">{titleLine1.slice(3, 6)}</span>
                    {" "}{titleLine1.slice(6)}
                  </>
                ) : (
                  titleLine1
                )}
              </h1>

              {/* Tagline */}
              {titleLine2 && (
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-golden-bright sm:text-base">
                  <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 2v4M16 2v4M21 17V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11ZM3 10h18" />
                  </svg>
                  <span>{titleLine2}</span>
                </div>
              )}

              {/* Description */}
              <p className="text-base leading-relaxed text-white/90 sm:text-lg">{description}</p>

              {/* CTA buttons */}
              <div className="mt-2 flex w-full flex-col items-stretch gap-4 sm:w-auto sm:flex-row sm:items-center">
                <Link
                  href="/browse-events"
                  className="group flex items-center justify-center gap-2 rounded-full bg-golden-deep px-8 py-3.5 text-sm font-bold text-white transition-colors hover:bg-golden-deep/90 sm:px-10 sm:text-base"
                >
                  {t("actions.browseEvents")}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" />
                </Link>
                <Link
                  href="/login"
                  className="flex items-center justify-center rounded-full border-2 border-white px-8 py-3.5 font-bold text-white transition-colors hover:bg-white hover:text-slate-900 sm:px-10"
                >
                  {t("actions.checkEvent")}
                </Link>
                <PastRegistrationHomeLink />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
      {/* Main hero area */}
      <div className="px-4 sm:px-8 py-16 sm:py-24 md:py-32 flex flex-col items-center relative max-w-[1200px] w-full mx-auto z-10">

        {/* Animated badge */}
        <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 mb-8 md:mb-10 cursor-default">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-golden-deep opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-golden-deep" />
          </div>
          <span className="text-xs font-medium text-gray-500">{badge}</span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[76px] font-bold text-slate-900 mb-4 sm:mb-6 leading-[1.1] text-center tracking-tight">
          {titleLine1.length > 6 ? (
            <>
              {titleLine1.slice(0, 3)}
              <span className="text-golden-deep">{titleLine1.slice(3, 6)}</span>
              {" "}{titleLine1.slice(6)}
            </>
          ) : (
            titleLine1
          )}
        </h1>

        {/* Tagline / date row */}
        {titleLine2 && (
          <div className="flex items-center justify-center mb-6 sm:mb-8">
            <div className="flex items-center gap-2 px-6 py-2.5 bg-sky-50 border border-sky-200 text-sky-800 rounded-full font-bold text-sm sm:text-base shadow-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 2v4M16 2v4M21 17V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11ZM3 10h18" />
              </svg>
              <span className="whitespace-nowrap">{titleLine2}</span>
            </div>
          </div>
        )}

        {/* Description */}
        <p className="text-base sm:text-lg md:text-xl text-gray-600 max-w-3xl text-center mb-10 leading-relaxed font-medium">
          {description}
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row gap-4 items-center w-full sm:w-auto">
          <Link
            href="/browse-events"
            className="w-full sm:w-auto justify-center group text-white text-sm sm:text-base font-bold px-8 sm:px-10 py-3.5 rounded-full hover:-translate-y-1 transition-all duration-300 flex items-center gap-2 bg-golden-deep"
          >
            {t("actions.browseEvents")}
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto justify-center group bg-white border-2 border-primary text-slate-900 rounded-full px-8 sm:px-10 py-3.5 font-bold hover:bg-primary hover:text-white hover:shadow-lg transition-all duration-300 flex items-center gap-2"
          >
            {t("actions.checkEvent")}
          </Link>
          <PastRegistrationHomeLink />
        </div>
      </div>
        </>
      )}

      {/* About the expo (design: section option 3, navy with edge-to-edge mining photo) */}
      <div className="relative overflow-hidden border-t-[3px] border-golden-bright bg-sidebar text-white">
        <div className="grid md:min-h-[480px] md:grid-cols-2">
          {/* Photo: on top on phones, left half on tablet / desktop, fading into the navy */}
          <div className="relative h-64 sm:h-80 md:h-auto">
            <img
              src="/mintex/mining-trucks.jpg"
              alt="Mining haul trucks being loaded at a quarry face"
              className="absolute inset-0 h-full w-full object-cover object-[55%_center]"
              loading="lazy"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,58,85,0)_55%,rgba(7,58,85,1)_100%)] md:bg-[linear-gradient(90deg,rgba(7,58,85,0)_55%,rgba(7,58,85,1)_100%)]"
            />
          </div>

          {/* Text */}
          <div className="relative z-10 flex flex-col justify-center gap-4 px-4 pb-14 pt-6 sm:px-8 md:max-w-[560px] md:py-16 md:pl-10 lg:pl-12">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-white/85">
              <span className="h-0.5 w-6 bg-golden-bright" aria-hidden="true" />
              About the expo
            </span>
            <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
              MINTEX <span className="text-golden-bright">Ethiopia</span> 2025
            </h2>
            <p className="text-base leading-relaxed text-white/90 sm:text-lg">
              The premier mining and minerals exhibition bringing together industry leaders,
              investors, and innovators to shape the future of Ethiopia&apos;s mining sector.
            </p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/about"
                className="inline-flex h-12 items-center justify-center rounded-full bg-golden-bright px-6 text-[15px] font-bold text-sidebar transition-colors hover:bg-golden-bright/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                About the expo
              </Link>
              <Link
                href="/floor-plan"
                className="inline-flex h-12 items-center justify-center rounded-full border-2 border-white/70 px-6 text-[15px] font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright"
              >
                View floor plan
              </Link>
            </div>
          </div>
        </div>

        {/* Faint MINTEX watermark, bottom right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-6 hidden select-none text-[9rem] font-bold leading-none tracking-[0.1em] text-transparent md:block lg:-bottom-14 lg:text-[11rem]"
          style={{ WebkitTextStroke: "2px rgba(255,255,255,0.08)" }}
        >
          MINTEX
        </div>
      </div>
    </section>
  );
}

// ─── Section: Why Attend ─────────────────────────────────────────────────────
const WHY_ATTEND_ITEMS = [
  {
    Icon: HandshakeIcon,
    title: "Network & Connect",
    detail:
      "Meet key stakeholders, investors, and partners from across the global mining industry in one venue.",
  },
  {
    Icon: UsersIcon,
    title: "Industry Leaders",
    detail:
      "Hear from world-class speakers and panelists bringing cutting-edge insights on mining technologies.",
  },
  {
    Icon: BriefcaseIcon,
    title: "Business Opportunities",
    detail:
      "Discover investment opportunities, forge new partnerships, and explore Ethiopia's vast mineral wealth.",
  },
];

/** Icon tile colours per card (design: Why Attend option 1). */
const WHY_ATTEND_TONES = [
  "bg-amber-100 text-golden-deep",
  "bg-sky-100 text-sky-800",
  "bg-green-100 text-green-800",
];

function WhyAttendSection() {
  return (
    <section className="bg-slate-50 text-slate-900">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-10 px-4 py-16 sm:px-8 md:py-20">
        {/* Heading */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-sm font-medium text-golden-deep">Why attend</span>
          <h2 className="text-3xl font-bold leading-tight sm:text-4xl">
            Why attend MIN<span className="text-golden-deep">TEX</span> Ethiopia 2025?
          </h2>
        </div>

        {/* Three cards: 1 column on phones, 3 from tablet up */}
        <div className="grid w-full grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
          {WHY_ATTEND_ITEMS.map((item, i) => (
            <div
              key={item.title}
              className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-6 sm:p-7"
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${WHY_ATTEND_TONES[i % WHY_ATTEND_TONES.length]}`}
                aria-hidden="true"
              >
                <item.Icon className="h-6 w-6" />
              </span>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="text-[15px] leading-relaxed text-slate-600">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Next step */}
        <Link
          href="/register"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-sidebar px-8 text-base font-bold text-white transition-colors hover:bg-sidebar/90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Register now
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

// ─── Section: Speakers ───────────────────────────────────────────────────────
function SpeakersSection() {
  const speakers = [
    {
      name: "Dr. Almaz Tadesse",
      title: "Geoscience Expert",
      message: "Exploring sustainable practices and innovation in the extraction of critical minerals for the energy transition.",
      image: "https://placehold.co/400x500/2F4858/FFFFFF?text=Speaker+1",
    },
    {
      name: "Mr. Samuel Bekele",
      title: "CEO, EthioMining",
      message: "Investment opportunities and navigating the regulatory landscape for international partners in Ethiopia.",
      image: "https://placehold.co/400x500/F89A1C/FFFFFF?text=Speaker+2",
    }
  ];

  return (
    <div className="relative bg-slate-100 py-20 overflow-hidden">
      <div className="absolute w-[800px] right-0 top-0 flex justify-center z-0">
        <img src="/mintex/hands.jpg" alt="hands" className="w-full object-cover opacity-100" />
      </div>
      <div className="relative z-10 max-w-[1200px] mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold mb-4 max-w-2xl text-slate-900">
          Our Speakers
        </h2>
        <p className="text-lg text-black lg:text-slate-900 mb-8 max-w-2xl bg-white/10 backdrop-blur p-2 rounded-md text-justify">
          Hear from industry leaders and experts sharing their insights on the future of mining.
        </p>

        <div className="flex items-center gap-4 mb-4 bg-white/10 backdrop-blur p-2 rounded-full w-fit">
          <button className="cursor-pointer hover:bg-gray-200 rounded-full transition-colors">
            <svg className="w-10 h-10 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button className="cursor-pointer hover:bg-gray-200 rounded-full transition-colors">
            <svg className="w-10 h-10 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>

        <div className="overflow-hidden">
          <div className="flex overflow-x-auto gap-6 pb-4 snap-x hide-scrollbar">
            {speakers.map((s, i) => (
              <div key={i} className="shrink-0 w-[300px] sm:w-[400px] lg:w-[500px] snap-center">
                <div className="flex flex-row items-center bg-white rounded-lg shadow-lg overflow-hidden h-52">
                  <img src={s.image} alt="Speaker" className="w-40 h-52 object-cover bg-gray-200" />
                  <div className="bg-sidebar bg-opacity-90 text-white p-6 flex flex-col justify-between w-full h-full">
                    <p className="mb-4 text-xs sm:text-sm line-clamp-4 leading-relaxed">{s.message}</p>
                    <div className="flex flex-col text-golden-deep">
                      <span className="font-semibold text-sm sm:text-base">{s.name}</span>
                      <span className="text-xs text-gray-300">{s.title}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Section: Partners ───────────────────────────────────────────────────────
function PartnersSection() {
  const allPartners = [
    { tier: "Platinum", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Platinum+1" },
    { tier: "Platinum", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Platinum+2" },
    { tier: "Platinum", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Platinum+3" },
    { tier: "Gold", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Gold+1" },
    { tier: "Gold", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Gold+2" },
    { tier: "Gold", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Gold+3" },
    { tier: "Silver", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Silver+1" },
    { tier: "Silver", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Silver+2" },
    { tier: "Silver", logo: "https://placehold.co/200x100/FFFFFF/2F4858?text=Silver+3" },
  ];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Platinum": return "bg-gray-800 text-white";
      case "Gold": return "bg-golden-deep text-white";
      case "Silver": return "bg-gray-400 text-white";
      default: return "bg-gray-200 text-gray-800";
    }
  };

  return (
    <div className="relative mt-10 bg-white py-16 md:py-20 overflow-hidden">
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4">
        <h2 className="text-3xl md:text-4xl font-bold mb-12 text-center text-slate-900">
          Our Partners
        </h2>
        
        <style>{`
          @keyframes marquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee {
            animation: marquee 25s linear infinite;
          }
          .animate-marquee:hover {
            animation-play-state: paused;
          }
        `}</style>

        {/* Unified Partners Marquee */}
        <div className="overflow-hidden w-full relative">
          {/* Fading Edges */}
          <div className="absolute top-0 left-0 w-24 h-full z-20 pointer-events-none bg-slate-50"></div>
          <div className="absolute top-0 right-0 w-24 h-full z-20 pointer-events-none bg-slate-50"></div>
          
          <div className="flex w-max animate-marquee items-center gap-4 md:gap-6 py-4">
            {[...allPartners, ...allPartners].map((p, i) => (
              <div key={i} className="relative group bg-white rounded-xl shadow-sm hover:shadow-md transition-all border border-gray-100 flex items-center justify-center p-4 w-[160px] sm:w-[200px] h-[100px] sm:h-[120px] shrink-0 cursor-pointer">
                {/* Tier Badge */}
                <div className={`absolute -top-3 -right-2 px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold shadow-sm z-10 ${getTierColor(p.tier)}`}>
                  {p.tier}
                </div>
                <img src={p.logo} alt={`${p.tier} partner logo`} className="w-full h-full object-contain filter group-hover:brightness-110 transition-all" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center mt-12">
          <Link href="/contact" className="px-8 py-3 text-slate-900 border border-primary font-semibold rounded-full bg-white hover:bg-gray-100 transition shadow flex items-center gap-2">
            Become A Sponsor
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Section: Stats & Potential ──────────────────────────────────────────────
const STATS = [
  { value: "500+", label: "Exhibitors" },
  { value: "10,000+", label: "Visitors" },
  { value: "200+", label: "Executives" },
  { value: "50+", label: "Sponsors" },
  { value: "100+", label: "Companies" },
  { value: "$2B+", label: "Transaction Volume" },
];

function StatsSection() {
  return (
    <section className="bg-white flex flex-col items-center py-16 px-4">
      <div className="w-full max-w-[1200px] flex flex-col gap-10 px-4 sm:px-6 md:px-0">
        <div className="flex flex-col lg:flex-row justify-between items-start gap-8 md:gap-12">
          <div className="flex-1">
            <h2 className="text-xl sm:text-2xl md:text-5xl font-bold text-black leading-snug md:leading-tight mb-6 text-center lg:text-left">
              Unleashing the Potential of Ethiopia&apos;s Mining Industry
            </h2>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center lg:justify-start">
              <Link
                href="/browse-events"
                className="border border-black rounded-full px-6 py-2 font-medium text-black hover:bg-gray-100 transition text-center text-sm"
              >
                Browse Events
              </Link>
              <Link
                href="/register"
                className="bg-primary text-white rounded-full px-10 py-2 font-medium hover:bg-primary/90 transition text-center text-sm"
              >
                Register
              </Link>
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-4 md:gap-6">
            <p className="text-gray-700 text-sm sm:text-base leading-relaxed text-justify">
              MINTEX Ethiopia 2025 is the country&apos;s foremost platform for the mining and minerals
              sector — connecting global investors, technology providers, and government stakeholders
              to drive sustainable development of Ethiopia&apos;s rich mineral resources.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 mt-2 text-slate-900">
              {STATS.map((s) => (
                <div key={s.label} className="text-center">
                  <div className="text-xl sm:text-3xl md:text-4xl font-bold">{s.value}</div>
                  <div className="text-gray-500 text-xs sm:text-sm">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Explore Previous Events banner */}
        <div className="w-full rounded-lg overflow-hidden relative mt-2">
          <img src="/mintex/constract.png" alt="Previous Events" className="w-full h-48 sm:h-64 md:h-[320px] object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-yellow-400/60" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col sm:flex-row items-center justify-between px-4 sm:px-8 py-4 sm:py-6 bg-black/60 gap-3 sm:gap-0">
            <span className="text-white text-lg sm:text-2xl md:text-3xl font-bold text-center sm:text-left">
              Explore Previous Events
            </span>
            <Link
              href="/browse-events"
              aria-label="Browse events"
              className="bg-golden-bright p-3 rounded-full hover:bg-golden-bright/90 transition-colors"
            >
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6 text-slate-900" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Section: Countdown ──────────────────────────────────────────────────────
function CountdownSection() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const eventDate = "2025-11-01T00:00:00Z";

  const { data: publicCards = [], isLoading: cardsLoading } =
    useGetPublicRegistrationCardsQuery();

  useEffect(() => {
    const target = new Date(eventDate).getTime();
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const diff = target - now;
      if (diff <= 0) {
        clearInterval(timer);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  return (
    <div
      className="relative min-h-[60vh] flex flex-col justify-center items-center bg-center bg-cover"
      style={{ backgroundImage: "url('/mintex/constract.png')" }}
    >
      <div className="absolute inset-0 bg-black/40 z-10" />
      <div className="max-w-[1200px] mx-auto flex flex-col justify-center items-center w-full relative z-20 py-24 gap-12">
        <div className="bg-black/70 text-white px-6 md:px-12 pt-10 md:pt-14 pb-6 md:pb-8 rounded-xl flex flex-col lg:flex-row items-center justify-between gap-10 md:gap-20 w-[90%] sm:w-auto shadow-2xl">
          <div className="text-center lg:text-left">
            <div className="text-xs sm:text-sm mb-2 text-gray-300">
              Event Countdown
            </div>
            <div className="text-2xl sm:text-4xl font-bold text-golden-deep whitespace-nowrap tracking-tight">
              {timeLeft.days} DAYS TO GO
            </div>
          </div>

          <div className="flex items-end gap-6 sm:gap-10 text-center">
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums">
                {timeLeft.hours.toString().padStart(2, "0")}
              </div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 text-sky-700">
                Hours
              </div>
            </div>
            <div className="text-3xl sm:text-5xl md:text-6xl font-light opacity-30 pb-6">:</div>
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums">
                {timeLeft.minutes.toString().padStart(2, "0")}
              </div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 text-sky-700">
                Minutes
              </div>
            </div>
            <div className="text-3xl sm:text-5xl md:text-6xl font-light opacity-30 pb-6">:</div>
            <div className="flex flex-col items-center">
              <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tabular-nums text-golden-bright">
                {timeLeft.seconds.toString().padStart(2, "0")}
              </div>
              <div className="text-xs sm:text-sm opacity-70 mt-2 text-sky-700">
                Seconds
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Registration Cards */}
        {cardsLoading ? (
          <div className="flex items-center gap-2 text-white bg-black/60 px-6 py-4 rounded-xl z-20 backdrop-blur-sm">
            <Loader2 className="w-5 h-5 animate-spin text-golden-deep" />
            <span className="text-sm font-medium">Loading registration options...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 z-20 w-[90%] max-w-[1200px]">
            {publicCards.map((card) => (
              <Link
                key={card.id}
                href={`/register?card=${card.slug}`}
                className="group bg-white/95 backdrop-blur-sm shadow-xl hover:shadow-2xl px-6 py-7 rounded-2xl flex flex-col justify-between gap-4 relative text-left hover:-translate-y-1.5 transition-all duration-300 border border-white/50 cursor-pointer overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 opacity-80 group-hover:opacity-100 transition-opacity bg-golden-deep" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-golden-deep flex items-center justify-center group-hover:bg-golden-deep group-hover:text-white transition-colors">
                      <DynamicIcon name={card.icon} className="w-5 h-5" />
                    </div>

                    {card.badge_text && (
                      <span className="text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-slate-900 px-2.5 py-1 rounded-full">
                        {card.badge_text}
                      </span>
                    )}
                  </div>

                  <div className="font-bold text-lg text-slate-900 group-hover:text-golden-deep transition-colors leading-snug">
                    {card.title}
                  </div>

                  <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                    {card.short_description || "Register for Mintex Expo 2025"}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-golden-deep">
                  <span>{card.availability?.label || "Register"}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="w-full bg-white py-8 px-4 border-t border-gray-200 flex flex-col items-center">
      <div className="w-full max-w-[1200px] flex flex-col lg:flex-row md:justify-between items-center mb-6 gap-8 md:gap-0">
        <img src="/mintex/logo.png" alt="MINTEX Ethiopia" className="w-20 h-20 object-contain mb-4 md:mb-0" />
        <div className="flex-1 flex flex-col items-center w-full">
          <div className="font-semibold text-black text-center mb-4 text-lg">
            Don&apos;t miss our future updates! Subscribe<br />to our newsletter.
          </div>
          <div className="flex w-full max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter email address"
              className="border border-gray-300 rounded-l-full px-4 py-2 w-full focus:outline-none text-sm"
            />
            <button
              type="button"
              className="bg-primary text-white rounded-r-full px-6 py-2 font-medium hover:bg-primary/90 transition text-sm"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>
      <div className="text-xs text-gray-400 mt-4 text-center">
        © {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.
      </div>
    </footer>
  );
}

// ─── Main export ─────────────────────────────────────────────────────────────
export default function Home() {
  return (
    <BrandedArea>
    <div className="min-h-screen bg-white relative overflow-hidden">

      <PublicHeader />
      <div className="public-nav-spacer" aria-hidden="true" />

      <HeroSection />
      <WhyAttendSection />
      <PartnersSection />
      <StatsSection />
      <Footer />
    </div>
    </BrandedArea>
  );
}

