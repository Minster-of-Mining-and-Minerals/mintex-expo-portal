"use client";

import { useMemo, useState } from "react";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Link } from "@/i18n/navigation";
import { useGetPublicSponsorshipLevelsQuery } from "@/redux/api/sponsorshipApi";
import { useGetPublicEventOverviewQuery, useGetPublicFloorPlanQuery } from "@/redux/api/eventManagementApi";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import { cn } from "@/lib/utils";
import { Loader2, Check, Award, AlertCircle, Users, Eye, HeartHandshake, Copy, ArrowRight } from "lucide-react";
import type { SponsorshipLevel } from "@/redux/types/sponsorship";

// ─── Static content (was hard-coded on the old page too) ─────────────────
const REASONS = [
  { icon: Users, title: "Meet decision-makers", text: "Ministers, regulators, investors and operators in one place." },
  { icon: Eye, title: "Be seen everywhere", text: "Stage, website, printed guide, badges and social media." },
  { icon: HeartHandshake, title: "Show your commitment", text: "Back the growth of Ethiopia's mining sector, publicly." },
];

const PARTICIPATION = {
  local: {
    label: "Ethiopian company",
    fee: "Registration fee USD 250",
    note: "Custom packages available on request.",
    options: [
      { title: "Premium booth", detail: "18 m² · premium spot" },
      { title: "Special booth", detail: "18 m² · special spot" },
      { title: "Regular booth", detail: "9 m² · regular spot" },
      { title: "Double regular booth", detail: "18 m² · regular spot" },
      { title: "Roll-up banner placement", detail: "2 × 1 m roll-up banner" },
    ],
  },
  foreign: {
    label: "Foreign company",
    fee: "Registration fee USD 250",
    note: null,
    options: [
      { title: "Premium booth", detail: "18 m² · premium spot" },
      { title: "Regular booth", detail: "9 m² · regular spot" },
      { title: "Double regular booth", detail: "18 m² · regular spot" },
      { title: "Roll-up banner placement", detail: "2 × 1 m roll-up banner" },
    ],
  },
} as const;

const BANKS = [
  { logo: "/mintex/cbe.png", name: "Commercial Bank of Ethiopia", account: "1000721733665", swift: "CBETETAA", branch: "Beklo Bet" },
  { logo: "/mintex/awash.png", name: "Awash Bank", account: "014100985417900", swift: "AWINETAXXX", branch: "Temenja Yaze" },
  { logo: "/mintex/boa.png", name: "Bank of Abyssinia", account: "239492533", swift: "ABYSETAAXXX", branch: "Wubshet Werqalemahu" },
];

const PAY_STEPS = [
  { title: "Apply", text: "Choose a package and send the short application form." },
  { title: "Get approved", text: "We confirm availability and send your agreement and invoice." },
  { title: "Pay", text: "Transfer to one of the accounts below, using your reference number." },
];

const money = (currency: string, amount: number | string) => `${currency} ${Number(amount).toLocaleString()}`;

/** "Platinum" (dark), featured (gold outline) or regular card. */
const tierTone = (lvl: SponsorshipLevel) => {
  const s = `${lvl.slug} ${lvl.color_scheme || ""}`.toLowerCase();
  if (s.includes("platinum")) return "dark" as const;
  if (lvl.is_featured) return "featured" as const;
  return "plain" as const;
};

const availabilityText = (lvl: SponsorshipLevel) => {
  const a = lvl.availability;
  if (!a) return "Open";
  if (a.is_open && a.remaining_capacity != null) return `${a.remaining_capacity} left`;
  return a.is_open ? "Open" : a.label;
};

export default function SponsorPage() {
  const { data: levels = [], isLoading, isError } = useGetPublicSponsorshipLevelsQuery();
  const { data: overviewResp } = useGetPublicEventOverviewQuery();
  const { data: floorResp } = useGetPublicFloorPlanQuery();
  const [showCompare, setShowCompare] = useState(false);
  const [origin, setOrigin] = useState<"local" | "foreign">("local");
  const [copied, setCopied] = useState<string | null>(null);

  const event = overviewResp?.data?.event;
  const stats = overviewResp?.data?.stats;
  const eventName = event?.title || "MINTEX Expo";

  const figures = [
    stats?.totalDays ? { value: String(stats.totalDays), label: "days of expo & conference" } : null,
    stats?.totalSpeakers ? { value: String(stats.totalSpeakers), label: "speakers and panellists" } : null,
    stats?.totalExhibitors ? { value: String(stats.totalExhibitors), label: "exhibiting companies" } : null,
    stats?.totalPrograms ? { value: String(stats.totalPrograms), label: "programme sessions" } : null,
  ].filter(Boolean) as { value: string; label: string }[];

  // Comparison table: one row per benefit title, in order of first appearance.
  const compareRows = useMemo(() => {
    const titles: string[] = [];
    levels.forEach((l) => l.benefits?.forEach((b) => !titles.includes(b.title) && titles.push(b.title)));
    return titles.map((title) => ({
      title,
      cells: levels.map((l) => {
        const b = l.benefits?.find((x) => x.title === title);
        return b ? b.description || "✓" : null;
      }),
    }));
  }, [levels]);

  // Small booth preview: first hall from the Booths page.
  const hall = floorResp?.data?.areas?.find((a) => a.slots?.length);
  const previewSlots = [...(hall?.slots ?? [])]
    .sort((x, y) => x.slot_code.localeCompare(y.slot_code, undefined, { numeric: true }))
    .slice(0, 15);

  const copyAccount = (account: string) => {
    navigator.clipboard?.writeText(account);
    setCopied(account);
    setTimeout(() => setCopied((c) => (c === account ? null : c)), 2000);
  };

  const participation = PARTICIPATION[origin];

  return (
    <div className="relative min-h-screen bg-[#F4F6F8] font-sans">
      <PublicHeader />
      <div className="public-nav-spacer" aria-hidden="true" />

      {/* Hero */}
      <header className="bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] px-4 pb-24 pt-14 text-white sm:px-6 sm:pt-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#E8C468] sm:text-sm">
              {eventName} · Partners
            </span>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[56px]">
              Put your brand at the centre of Ethiopia&apos;s mining sector
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              Reach ministers, investors, operators and buyers. Choose a partnership package, or talk to us about a
              custom one.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#packages"
                className="inline-flex min-h-[54px] items-center rounded-full bg-[#E8C468] px-7 font-extrabold text-[#052B40] shadow-[0_8px_20px_rgba(232,196,104,0.35)] transition hover:bg-[#dfb64f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                See packages
              </a>
              <Link
                href="/help"
                className="inline-flex min-h-[54px] items-center rounded-full border-[1.5px] border-white/60 px-6 font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Talk to the partnerships team
              </Link>
            </div>
          </div>

          {figures.length > 0 && (
            <dl className="grid grid-cols-2 gap-3">
              {figures.map((f) => (
                <div key={f.label} className="flex flex-col-reverse rounded-[18px] border border-white/15 bg-white/[0.07] p-5">
                  <dt className="mt-2 text-sm text-white/80">{f.label}</dt>
                  <dd className="text-4xl font-extrabold leading-none text-[#E8C468]">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <main className="relative mx-auto -mt-12 max-w-[1248px] px-4 sm:px-6">
        {/* Why sponsor */}
        <section aria-label="Why sponsor" className="grid gap-4 md:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-4 rounded-[18px] bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)]">
              <span className="flex size-[46px] shrink-0 items-center justify-center rounded-xl bg-[#073A55] text-[#E8C468]">
                <Icon className="size-[22px]" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[17px] font-bold text-[#052B40]">{title}</span>
                <span className="text-[15px] leading-relaxed text-slate-600">{text}</span>
              </span>
            </div>
          ))}
        </section>

        {/* Packages */}
        <section id="packages" aria-labelledby="packages-title" className="scroll-mt-28 pt-20 sm:pt-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#8B6A0E] sm:text-sm">
                Partnership packages
              </span>
              <h2 id="packages-title" className="mt-2 text-3xl font-extrabold tracking-tight text-[#052B40] sm:text-[38px]">
                Choose how visible you want to be
              </h2>
            </div>
            {levels.length > 1 && compareRows.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                aria-expanded={showCompare}
                aria-controls="compare-table"
                className="inline-flex min-h-[46px] items-center rounded-full border-[1.5px] border-[#073A55] bg-white px-5 font-bold text-[#073A55] transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                {showCompare ? "Hide comparison" : "Compare all benefits"}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center rounded-[20px] border border-slate-200 bg-white p-16 text-center">
              <Loader2 className="mb-3 size-10 animate-spin text-[#073A55]" aria-hidden="true" />
              <div className="font-bold text-[#052B40]">Loading packages…</div>
            </div>
          ) : isError ? (
            <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-12 text-center">
              <AlertCircle className="mx-auto mb-2 size-10 text-amber-600" aria-hidden="true" />
              <h3 className="text-lg font-bold text-amber-900">We couldn&apos;t load the packages</h3>
              <p className="mt-1 text-sm text-amber-800">Please refresh the page or contact the partnerships team.</p>
            </div>
          ) : levels.length === 0 ? (
            <div className="rounded-[20px] border border-slate-200 bg-white p-12 text-center">
              <Award className="mx-auto mb-3 size-12 text-[#8B6A0E]" aria-hidden="true" />
              <h3 className="text-lg font-bold text-[#052B40]">Sponsorship packages open soon</h3>
              <p className="mt-1 text-sm text-slate-600">Talk to the partnerships team about a custom package in the meantime.</p>
            </div>
          ) : (
            <div
              className={cn(
                "grid items-stretch gap-5 pt-3 sm:grid-cols-2",
                levels.length >= 4 ? "xl:grid-cols-4" : levels.length === 3 ? "lg:grid-cols-3" : ""
              )}
            >
              {levels.map((lvl) => {
                const tone = tierTone(lvl);
                const dark = tone === "dark";
                const isOpen = lvl.availability?.is_open ?? true;
                const badge = lvl.badge_text || (lvl.is_featured ? "Featured" : null);
                return (
                  <article
                    key={lvl.id}
                    className={cn(
                      "relative flex flex-col gap-2.5 rounded-[22px] px-6 pb-6 pt-7 transition-transform duration-200 motion-safe:hover:-translate-y-1",
                      dark && "bg-[#052B40] text-white shadow-[0_16px_36px_rgba(3,30,45,0.25)]",
                      tone === "featured" &&
                        "border-2 border-[#E8C468] bg-white shadow-[0_0_0_4px_rgba(232,196,104,0.22),0_14px_32px_rgba(3,30,45,0.10)]",
                      tone === "plain" && "border border-slate-200 bg-white shadow-[0_10px_28px_rgba(3,30,45,0.06)]"
                    )}
                  >
                    {badge && (
                      <span className="absolute -top-3.5 left-6 rounded-full bg-[#E8C468] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.04em] text-[#052B40]">
                        {badge}
                      </span>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex size-11 items-center justify-center rounded-xl",
                          dark ? "bg-[#E8C468]/15 text-[#E8C468]" : tone === "featured" ? "bg-[#FBF5E3] text-[#8B6A0E]" : "bg-[#E7EEF3] text-[#073A55]"
                        )}
                      >
                        <DynamicIcon name={lvl.icon || "Award"} className="size-[22px]" />
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-bold",
                          !isOpen
                            ? "bg-slate-200 text-slate-600"
                            : lvl.availability?.remaining_capacity != null
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-50 text-emerald-700"
                        )}
                      >
                        {availabilityText(lvl)}
                      </span>
                    </div>
                    <h3 className={cn("mt-1.5 text-2xl font-extrabold", dark ? "text-white" : "text-[#052B40]")}>{lvl.name}</h3>
                    <div className={cn("text-[26px] font-extrabold tracking-tight tabular-nums", dark ? "text-[#E8C468]" : "text-[#052B40]")}>
                      {money(lvl.currency, lvl.amount)}
                    </div>
                    {lvl.description && (
                      <p className={cn("mb-1.5 text-sm leading-relaxed", dark ? "text-white/75" : "text-slate-500")}>
                        {lvl.description}
                      </p>
                    )}
                    <ul className="flex flex-1 flex-col gap-2.5">
                      {(lvl.benefits || []).map((b, i) => (
                        <li
                          key={b.id || i}
                          className={cn("flex items-start gap-2.5 text-sm leading-snug", dark ? "text-white/90" : "text-slate-700")}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-px flex size-5 shrink-0 items-center justify-center rounded-full",
                              dark ? "bg-[#E8C468] text-[#052B40]" : "bg-emerald-50 text-emerald-700"
                            )}
                          >
                            <Check className="size-3 stroke-[3]" />
                          </span>
                          <span>
                            {b.title}
                            {b.description && (
                              <span className={cn("font-semibold", dark ? "text-[#E8C468]" : "text-[#052B40]")}>
                                {" "}
                                · {b.description}
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {isOpen ? (
                      <Link
                        href={`/register?card=sponsor-registration&level=${lvl.slug}`}
                        className={cn(
                          "mt-4 inline-flex min-h-[50px] items-center justify-center rounded-full font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50",
                          dark || tone === "featured"
                            ? "bg-[#E8C468] text-[#052B40] hover:bg-[#dfb64f]"
                            : "border-[1.5px] border-[#073A55] text-[#073A55] hover:bg-[#073A55] hover:text-white"
                        )}
                      >
                        Apply for {lvl.name}
                      </Link>
                    ) : (
                      <span className="mt-4 inline-flex min-h-[50px] items-center justify-center rounded-full bg-slate-200 font-bold text-slate-500">
                        {lvl.availability?.label || "Unavailable"}
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {showCompare && compareRows.length > 0 && (
            <div id="compare-table" className="mt-6 overflow-x-auto rounded-[18px] border border-slate-200 bg-white">
              <table className="w-full min-w-[640px] border-collapse text-[15px]">
                <caption className="sr-only">Package comparison</caption>
                <thead>
                  <tr className="bg-[#052B40] text-white">
                    <th scope="col" className="px-5 py-3.5 text-left font-bold">Benefit</th>
                    {levels.map((l) => (
                      <th key={l.id} scope="col" className="px-3 py-3.5 text-center font-bold">{l.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((row, i) => (
                    <tr key={row.title} className={cn("border-t border-slate-200", i % 2 ? "bg-slate-50" : "bg-white")}>
                      <th scope="row" className="px-5 py-3 text-left font-semibold text-slate-700">{row.title}</th>
                      {row.cells.map((c, j) => (
                        <td key={j} className={cn("px-3 py-3 text-center", c ? "font-semibold text-[#052B40]" : "text-slate-400")}>
                          {c ?? <span aria-label="Not included">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {levels.length > 0 && (
            <p className="mt-5 text-sm text-slate-500">
              Need something different?{" "}
              <Link href="/help" className="font-bold text-[#073A55] hover:underline">
                Ask for a custom package
              </Link>
              .
            </p>
          )}
        </section>

        {/* Exhibiting instead (replaces the participation carousels) */}
        <section
          aria-labelledby="exhibit-title"
          className="mt-20 grid overflow-hidden rounded-[24px] bg-[#052B40] text-white sm:mt-24 lg:grid-cols-[1.1fr_1fr]"
        >
          <div className="p-7 sm:p-11">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#E8C468] sm:text-sm">Exhibiting instead?</span>
            <h2 id="exhibit-title" className="mt-2.5 text-[28px] font-extrabold leading-tight sm:text-[32px]">
              Book a booth, no sponsorship needed
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/80">
              Pick a free booth on the floor plan, then register your company. Your booth is held while we review.
            </p>

            <div role="group" aria-label="Company type" className="mt-6 inline-flex rounded-full bg-white/10 p-1">
              {(Object.keys(PARTICIPATION) as (keyof typeof PARTICIPATION)[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={origin === k}
                  onClick={() => setOrigin(k)}
                  className={cn(
                    "min-h-10 rounded-full px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 sm:px-5",
                    origin === k ? "bg-[#E8C468] text-[#052B40]" : "text-white/85 hover:text-white"
                  )}
                >
                  {PARTICIPATION[k].label}
                </button>
              ))}
            </div>

            <ul className="mt-5 grid max-w-xl gap-px overflow-hidden rounded-[14px] bg-white/15">
              {participation.options.map((o) => (
                <li key={o.title} className="flex justify-between gap-4 bg-[#052B40]/95 px-4 py-3">
                  <span className="font-semibold">{o.title}</span>
                  <span className="text-right text-sm text-white/70">{o.detail}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-semibold text-[#E8C468]">
              {participation.fee}.{participation.note ? ` ${participation.note}` : ""}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/floor-plan"
                className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#E8C468] px-6 font-extrabold text-[#052B40] transition hover:bg-[#dfb64f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Choose a booth
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/register?card=exhibitor-registration"
                className="inline-flex min-h-[50px] items-center rounded-full border-[1.5px] border-white/55 px-5 font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Exhibitor registration
              </Link>
            </div>
          </div>

          {/* Booth preview (live from the Booths page) */}
          {previewSlots.length > 0 && hall && (
            <Link
              href="/floor-plan"
              aria-label={`${hall.name}: ${hall.available_slots} free booths. Open the Booths page`}
              className="flex flex-col justify-center gap-3 bg-[#073A55] p-7 transition hover:bg-[#08445f] sm:p-9"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-white/75">
                <span className="font-semibold text-white">{hall.name}</span>
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-emerald-500" />
                    {hall.available_slots} free
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] border border-white/40 bg-[#0B4F70]" />
                    Taken
                  </span>
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2" aria-hidden="true">
                {previewSlots.map((s) => {
                  const free = s.status === "AVAILABLE";
                  return (
                    <span
                      key={s.id}
                      className={cn(
                        "flex h-11 items-center justify-center rounded-lg font-mono text-xs font-bold",
                        free ? "bg-emerald-500 text-[#052B40]" : "border border-white/20 bg-[#0B4F70] text-white/55"
                      )}
                    >
                      {s.slot_code}
                    </span>
                  );
                })}
              </div>
            </Link>
          )}
        </section>

        {/* How to pay */}
        <section aria-labelledby="pay-title" className="mt-20 sm:mt-24">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#8B6A0E] sm:text-sm">Payment</span>
          <h2 id="pay-title" className="mt-2 text-3xl font-extrabold text-[#052B40] sm:text-[34px]">How to pay</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {PAY_STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#E8C468] font-extrabold text-[#052B40]">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-bold text-[#052B40]">{s.title}</span>
                  <span className="text-sm leading-relaxed text-slate-600">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {BANKS.map((bk) => (
              <div key={bk.account} className="rounded-[18px] border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bk.logo} alt="" className="h-11 w-14 object-contain" />
                  <span className="font-bold text-[#052B40]">{bk.name}</span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                  <span className="flex min-w-0 flex-col">
                    <span className="text-xs text-slate-500">Account number</span>
                    <span className="truncate font-mono text-lg font-bold text-[#052B40]">{bk.account}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyAccount(bk.account)}
                    aria-label={`Copy ${bk.name} account number`}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-sm font-bold text-[#073A55] transition hover:bg-[#E7EEF3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                  >
                    {copied === bk.account ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copied === bk.account ? "Copied" : "Copy"}
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1.5 text-sm">
                  <dt className="text-slate-500">SWIFT</dt>
                  <dd className="text-right font-semibold text-slate-800">{bk.swift}</dd>
                  <dt className="text-slate-500">Branch</dt>
                  <dd className="text-right font-semibold text-slate-800">{bk.branch}</dd>
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-3.5 text-sm text-slate-500">
            Use your registration reference number as the payment reason, so we can match your payment.
          </p>
        </section>

        {/* Final call to action */}
        <section className="mb-20 mt-20 flex flex-wrap items-center justify-between gap-6 rounded-[24px] bg-gradient-to-r from-[#E8C468] to-[#F3DC9C] p-8 sm:mt-24 sm:p-11">
          <div className="max-w-2xl">
            <h2 className="text-[28px] font-extrabold leading-tight text-[#052B40] sm:text-[32px]">
              Ready to partner with {eventName}?
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[#3B3320]">
              Apply in about 5 minutes. Our partnerships team gets back to you after reviewing your application.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register?card=sponsor-registration"
              className="inline-flex min-h-[54px] items-center rounded-full bg-[#052B40] px-7 font-extrabold text-white transition hover:bg-[#073A55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#052B40]/30"
            >
              Apply for sponsorship
            </Link>
            <Link
              href="/help"
              className="inline-flex min-h-[54px] items-center rounded-full border-[1.5px] border-[#052B40] px-6 font-bold text-[#052B40] transition hover:bg-white/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#052B40]/30"
            >
              Talk to the team
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
