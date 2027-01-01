"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Link } from "@/i18n/navigation";
import { useGetPublicRegistrationCardsQuery } from "@/redux/api/registrationApi";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";
import { useEventCountdown } from "@/features/public-portal/event/useEventCountdown";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { cn } from "@/lib/utils";
import {
  Building2,
  Check,
  ChevronRight,
  Lightbulb,
  Loader2,
  Mic,
  Target,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// ─── Content (same facts as the previous About page) ──────────────────────
const PILLARS: { icon: LucideIcon; title: string; text: string; link: string; href: string }[] = [
  { icon: Building2, title: "Exhibition", text: "Companies from across the mining value chain on the expo floor.", link: "Browse exhibitors", href: "/exhibitors" },
  { icon: Mic, title: "Conference", text: "Keynotes and thematic forums on policy, investment and technology.", link: "See the programme", href: "/event" },
  { icon: Users, title: "Investor matchmaking", text: "Meetings between investors, operators, suppliers and SMEs.", link: "Register to take part", href: "/register" },
  { icon: Wrench, title: "Technology demos", text: "Hands-on demonstrations of mining equipment and technology.", link: "Find a booth", href: "/floor-plan" },
];

const EDITIONS = [
  {
    name: "Inaugural edition",
    when: "1st edition",
    text: "Set out to position Ethiopia as a prominent hub for mining and technology in Africa, with innovations across the mining value chain. It also saw the debut of the EthiopianMinerals.apk gemstone trading platform.",
    facts: ["Local and international companies", "Gemstone trading platform launched"],
  },
  {
    name: "Second edition",
    when: "2nd edition",
    text: "Widened the circle to miners, investors and technology providers, with a symposium on “Investing in Ethiopia” and a showcase for the local and international gem community.",
    facts: ["“Investing in Ethiopia” symposium", "Local and international gem showcase"],
  },
  {
    name: "Third edition",
    when: "3rd edition",
    text: "Focused on promoting minerals, creating market linkages for mineral products and showcasing technology, with forums on the sector's opportunities, challenges and successes.",
    facts: ["Market linkages for mineral products", "Forums showing the government's commitment"],
  },
  {
    name: "Fourth edition",
    when: "2025",
    text: "Brought together investors, policymakers and SMEs to explore growth through thematic forums, hands-on demonstrations and investor matchmaking.",
    facts: ["Thematic forums", "Investor matchmaking"],
  },
];



const fmtRange = (start?: string, end?: string) => {
  if (!start) return "";
  const s = new Date(start);
  const e = end ? new Date(end) : s;
  if (Number.isNaN(s.getTime())) return "";
  const full = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  if (s.toDateString() === e.toDateString()) return full(s);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) return `${s.getDate()}–${full(e)}`;
  return `${s.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} – ${full(e)}`;
};

const pad = (n: number) => String(n).padStart(2, "0");

const Eyebrow = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
  <span className={cn("text-xs font-bold uppercase tracking-[0.08em] sm:text-sm", light ? "text-[#E8C468]" : "text-[#8B6A0E]")}>
    {children}
  </span>
);

export default function AboutPage() {
  const { data: overviewResp } = useGetPublicEventOverviewQuery();
  const { data: cards = [], isLoading: cardsLoading } = useGetPublicRegistrationCardsQuery();
  const overview = overviewResp?.data;
  const event = overview?.event;
  const cd = useEventCountdown(overview?.countdown?.target_datetime, overview?.countdown?.end_datetime);

  // Timeline: past editions + this year's event (when it exists)
  const timeline = [
    ...EDITIONS.map((e, i) => ({ ...e, mark: String(i + 1), current: false })),
    ...(event
      ? [
          {
            name: event.title,
            when: `${fmtRange(event.start_date, event.end_date)} · this year`,
            text:
              event.short_description ||
              "The exhibition floor, conference programme, investor matchmaking and technology demonstrations. Registration is open now.",
            facts: ["Choose your booth online", "Sponsorship packages open"],
            mark: "★",
            current: true,
          },
        ]
      : []),
  ];
  const [active, setActive] = useState<number | null>(null);
  const activeIdx = active ?? timeline.length - 1;
  const edition = timeline[activeIdx];

  // On narrow screens the timeline scrolls sideways: keep the selected edition in view
  // (horizontal only, so the page itself doesn't jump).
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = stripRef.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!strip || !tab || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
  }, [activeIdx, timeline.length]);

  const eventDates = fmtRange(event?.start_date, event?.end_date);

  const st = overview?.stats;
  const stats = [
    { value: timeline.length, label: "Editions so far" },
    { value: st?.totalDays ?? 0, label: "Event days this year" },
    { value: st?.totalPrograms ?? 0, label: "Sessions" },
    { value: st?.totalSpeakers ?? 0, label: "Speakers" },
    { value: st?.totalExhibitors ?? 0, label: "Exhibitors" },
    { value: st?.totalSponsors ?? 0, label: "Sponsors" },
    { value: st?.totalRegistered ?? 0, label: "Registered participants" },
  ].filter((x) => x.value > 0);

  return (
    <div className="relative min-h-screen bg-[#F4F6F8] font-sans">
      <PublicHeader />

      {/* Hero */}
      <header className="relative overflow-hidden bg-[#052B40] text-white">
        <Image
          src="/mintex/mining-trucks.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[60%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,43,64,0.96)_0%,rgba(5,43,64,0.86)_45%,rgba(5,43,64,0.4)_100%)]"
        />
        <div className="relative mx-auto max-w-[1200px] px-4 pb-28 pt-[calc(var(--public-nav-h)+3rem)] sm:px-6 sm:pb-32 sm:pt-[calc(var(--public-nav-h)+4.5rem)]">
          <Eyebrow light>About MINTEX Ethiopia</Eyebrow>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[58px]">
            Where Ethiopia&apos;s mining sector meets the world
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            The national mining and minerals exhibition, organised by the Ministry of Mines. It brings together industry
            leaders, investors and innovators to shape the future of the sector.
          </p>

          {event && (
            <div className="mt-9 inline-flex max-w-full flex-wrap items-center gap-5 rounded-[18px] border border-white/20 bg-white/[0.08] px-5 py-4 backdrop-blur-sm sm:gap-6">
              <span className="flex flex-col gap-0.5">
                <span className="text-[13px] text-white/75">
                  {event.title}
                  {event.venue ? ` · ${event.venue}` : ""}
                </span>
                {eventDates && <span className="text-[17px] font-bold">{eventDates}</span>}
              </span>
              {cd && cd.state === "UPCOMING" && (
                <>
                  <span aria-hidden="true" className="hidden w-px self-stretch bg-white/20 sm:block" />
                  <span
                    role="timer"
                    aria-label={`${cd.days} days and ${cd.hours} hours to go`}
                    className="flex gap-4"
                  >
                    {[
                      { v: String(cd.days), l: "days" },
                      { v: pad(cd.hours), l: "hours" },
                      { v: pad(cd.minutes), l: "min" },
                      { v: pad(cd.seconds), l: "sec" },
                    ].map((p) => (
                      <span key={p.l} className="flex min-w-11 flex-col items-center" aria-hidden="true">
                        <span className="font-mono text-[26px] font-bold leading-none tabular-nums text-[#E8C468]">{p.v}</span>
                        <span className="mt-1 text-xs text-white/70">{p.l}</span>
                      </span>
                    ))}
                  </span>
                </>
              )}
              {cd && cd.state === "LIVE" && (
                <span className="rounded-full bg-emerald-500 px-3 py-1 text-sm font-bold text-[#052B40]">
                  Happening now · Day {cd.liveDay}
                </span>
              )}
              <Link
                href="/register"
                className="inline-flex min-h-[46px] items-center rounded-full bg-[#E8C468] px-5 font-extrabold text-[#052B40] transition hover:bg-[#dfb64f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Register now
              </Link>
            </div>
          )}
        </div>
      </header>

      <main>
        {/* Who we are */}
        <section aria-labelledby="about-who" className="relative mx-auto -mt-14 max-w-[1248px] px-4 sm:px-6">
          <div className="grid items-center gap-10 rounded-[24px] bg-white p-6 shadow-[0_14px_36px_rgba(3,30,45,0.10)] sm:p-11 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <Eyebrow>Who we are</Eyebrow>
              <h2 id="about-who" className="mt-2.5 text-[28px] font-extrabold leading-tight text-[#052B40] sm:text-[32px]">
                The premier mining and minerals exhibition in East Africa
              </h2>
              <p className="mt-3.5 text-base leading-relaxed text-slate-600 sm:text-[17px]">
                MINTEX connects Ethiopia&apos;s mining sector with global investors, technology providers and industry
                experts, and gives local companies a stage to reach new markets.
              </p>
              <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
                {[
                  {
                    icon: Target,
                    title: "Our mission",
                    text: "A world-class platform that connects Ethiopia's mining sector with global investors, technology providers and experts, fostering growth and sustainable development.",
                  },
                  {
                    icon: Lightbulb,
                    title: "Innovation hub",
                    text: "Mining technology, equipment and solutions from around the world, to drive sustainable development of Ethiopia's mineral resources.",
                  },
                ].map(({ icon: Icon, title, text }) => (
                  <div key={title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <span className="flex size-10 items-center justify-center rounded-[10px] bg-[#073A55] text-[#E8C468]">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 text-[17px] font-extrabold text-[#052B40]">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{text}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid h-[320px] grid-cols-2 grid-rows-2 gap-3 sm:h-[412px]">
              <div className="relative row-span-2 overflow-hidden rounded-[18px] bg-black">
                <Image src="/mintex/black-hands.png" alt="Ore held in two hands" fill sizes="(min-width: 1024px) 260px, 50vw" className="object-cover" />
              </div>
              <div className="relative overflow-hidden rounded-[18px] bg-slate-200">
                <Image src="/mintex/hands.jpg" alt="Raw gold-coloured minerals held in two hands" fill sizes="(min-width: 1024px) 260px, 50vw" className="object-cover object-[72%_50%]" />
              </div>
              <div className="relative overflow-hidden rounded-[18px] bg-[#F1F5F9]">
                <Image src="/mintex/stones.png" alt="Polished gemstones" fill sizes="(min-width: 1024px) 260px, 50vw" className="object-contain p-3" />
              </div>
            </div>
          </div>
        </section>

        {/* What happens at MINTEX */}
        <section aria-labelledby="about-what" className="mx-auto max-w-[1248px] px-4 pt-20 sm:px-6 sm:pt-24">
          <Eyebrow>What happens at MINTEX</Eyebrow>
          <h2 id="about-what" className="mt-2 text-3xl font-extrabold tracking-tight text-[#052B40] sm:text-4xl">
            Four ways to take part
          </h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(({ icon: Icon, title, text, link, href }) => (
              <Link
                key={title}
                href={href}
                className="group flex flex-col gap-2.5 rounded-[18px] border border-slate-200 bg-white p-6 transition motion-safe:hover:-translate-y-1 hover:border-[#E8C468] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                <span className="flex size-[46px] items-center justify-center rounded-xl bg-[#FBF5E3] text-[#8B6A0E]">
                  <Icon className="size-[22px]" aria-hidden="true" />
                </span>
                <span className="text-lg font-bold text-[#052B40]">{title}</span>
                <span className="flex-1 text-[15px] leading-relaxed text-slate-600">{text}</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#073A55]">
                  {link}
                  <ChevronRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Journey */}
        <section aria-labelledby="about-journey" className="mt-20 bg-[#052B40] px-4 py-16 text-white sm:mt-24 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-[1200px]">
            <Eyebrow light>Our journey</Eyebrow>
            <h2 id="about-journey" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              How MINTEX has grown
            </h2>

            <div ref={stripRef} className="-mx-4 mt-9 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              <div
                role="tablist"
                aria-label="Editions"
                className="relative grid min-w-[640px] gap-3 [&>button]:min-w-0"
                style={{ gridTemplateColumns: `repeat(${timeline.length}, minmax(0, 1fr))` }}
              >
                <span aria-hidden="true" className="absolute left-6 right-6 top-6 h-0.5 bg-white/20" />
                {timeline.map((e, i) => {
                  const on = i === activeIdx;
                  return (
                    <button
                      key={e.name}
                      type="button"
                      role="tab"
                      id={`edition-tab-${i}`}
                      aria-selected={on}
                      aria-controls="edition-panel"
                      onClick={() => setActive(i)}
                      className={cn(
                        "relative flex flex-col items-start gap-1.5 border-b-[3px] pb-4 pr-3 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50",
                        on ? "border-[#E8C468]" : "border-transparent hover:border-white/30"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-12 items-center justify-center rounded-full text-[17px] font-extrabold transition",
                          on
                            ? "bg-[#E8C468] text-[#052B40] shadow-[0_0_0_6px_rgba(232,196,104,0.25)]"
                            : e.current
                            ? "border-2 border-[#E8C468] bg-[#052B40] text-[#E8C468]"
                            : "border-2 border-white/30 bg-[#0B4F70] text-white"
                        )}
                      >
                        {e.mark}
                      </span>
                      <span className="text-base font-extrabold">{e.name}</span>
                      <span className="text-[13px] text-white/75">{e.when}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {edition && (
              <div
                id="edition-panel"
                role="tabpanel"
                aria-labelledby={`edition-tab-${activeIdx}`}
                className="mt-5 grid items-center gap-7 rounded-[20px] border border-white/15 bg-white/[0.06] p-6 sm:p-8 lg:grid-cols-[1fr_300px]"
              >
                <div>
                  <h3 className="text-2xl font-extrabold text-[#E8C468]">{edition.name}</h3>
                  <p className="mt-2.5 text-base leading-relaxed text-white/90 sm:text-[17px]">{edition.text}</p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {edition.facts.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[15px] text-white/90">
                      <span className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#E8C468] text-[#052B40]">
                        <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Numbers: editions to date + live counts for this year's event (zeros hidden) */}
        {stats.length > 0 && (
          <section aria-labelledby="about-numbers" className="mx-auto max-w-[1248px] px-4 pt-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <Eyebrow>By the numbers</Eyebrow>
                <h2 id="about-numbers" className="mt-2 text-3xl font-extrabold tracking-tight text-[#052B40] sm:text-4xl">
                  MINTEX at a glance
                </h2>
              </div>
              {event?.title && <span className="text-sm text-slate-500">Live figures for {event.title}</span>}
            </div>
            <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {stats.map((s, i) => (
                <div
                  key={s.label}
                  className={cn(
                    "flex flex-col-reverse gap-1.5 rounded-[18px] p-5 sm:p-6",
                    i === 0 ? "bg-[#E8C468]" : "border border-slate-200 bg-white"
                  )}
                >
                  <dt className={cn("text-sm font-semibold", i === 0 ? "text-[#3B3320]" : "text-slate-500")}>{s.label}</dt>
                  <dd className="text-3xl font-extrabold leading-none tracking-tight text-[#052B40] tabular-nums sm:text-4xl">
                    {s.value.toLocaleString("en-US")}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Organiser */}
        <section aria-labelledby="about-org" className="mx-auto max-w-[1248px] px-4 pt-20 sm:px-6">
          <div className="grid items-center gap-6 rounded-[24px] border border-slate-200 bg-white p-6 sm:grid-cols-[auto_1fr_auto] sm:gap-7 sm:p-10">
            <Image src="/mintex/logo.png" alt="" width={88} height={88} className="size-[72px] object-contain sm:size-[88px]" />
            <div>
              <Eyebrow>Organised by</Eyebrow>
              <h2 id="about-org" className="mt-1.5 text-2xl font-extrabold text-[#052B40] sm:text-[26px]">
                Ministry of Mines, Federal Democratic Republic of Ethiopia
              </h2>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-600">
                MINTEX reflects the government&apos;s commitment to a transparent, investment-ready and sustainable mining
                sector.
              </p>
            </div>
            <Link
              href="/help"
              className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border-[1.5px] border-[#073A55] px-6 font-bold text-[#073A55] transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              Contact us
            </Link>
          </div>
        </section>

        {/* Call to action with the registration cards */}
        <section aria-labelledby="about-cta" className="mx-auto max-w-[1248px] px-4 pb-20 pt-20 sm:px-6 sm:pb-24">
          <div className="rounded-[24px] bg-[linear-gradient(135deg,#052B40_0%,#073A55_100%)] p-6 text-white sm:p-11">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="about-cta" className="text-[28px] font-extrabold leading-tight sm:text-[32px]">
                  Be part of {event?.title || "MINTEX Expo"}
                </h2>
                <p className="mt-2 text-base text-white/80">Choose how you take part.</p>
              </div>
              <Link href="/event" className="inline-flex min-h-11 items-center font-bold text-[#E8C468] hover:underline">
                See the full programme →
              </Link>
            </div>

            {cardsLoading ? (
              <div className="mt-6 flex items-center gap-2 text-white/80">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                Loading registration options…
              </div>
            ) : cards.length > 0 ? (
              <div className={cn("mt-6 grid gap-3.5 sm:grid-cols-2", cards.length >= 3 && "lg:grid-cols-3")}>
                {cards.map((c) => (
                  <Link
                    key={c.id}
                    href={`/register?card=${c.slug}`}
                    className="flex items-center gap-3.5 rounded-2xl bg-white px-5 py-4 text-[#052B40] transition motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/60"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E7EEF3] text-[#073A55]">
                      <DynamicIcon name={c.icon} className="size-[22px]" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[17px] font-bold">{c.title}</span>
                      {c.short_description && (
                        <span className="line-clamp-1 text-sm text-slate-600">{c.short_description}</span>
                      )}
                    </span>
                    {c.badge_text && (
                      <span className="shrink-0 rounded-full bg-[#FBF5E3] px-2.5 py-1 text-xs font-extrabold text-[#8B6A0E]">
                        {c.badge_text}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <Link
                href="/register"
                className="mt-6 inline-flex min-h-[52px] items-center rounded-full bg-[#E8C468] px-6 font-extrabold text-[#052B40]"
              >
                Register
              </Link>
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
