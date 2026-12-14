"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useGetPublicFloorPlanQuery } from "@/redux/api/eventManagementApi";
import type { PublicFloorPlanArea } from "@/redux/types/eventManagement";
import { BELOW_NAV_DIALOG } from "@/features/public-portal/event/speakerUi";
import { formatBoothPrice } from "@/components/registration/BoothPickerField";
import { toFileSrc } from "@/utils/fileUrl";
import { cn } from "@/lib/utils";
import { ArrowRight, Search } from "lucide-react";

type Slot = PublicFloorPlanArea["slots"][number];
type Status = "ALL" | "FREE" | "TAKEN";

const isTaken = (s: Slot) => s.status === "ALLOCATED" || s.status === "OCCUPIED";
const isFree = (s: Slot) => s.status === "AVAILABLE";
const byCode = (a: Slot, b: Slot) => a.slot_code.localeCompare(b.slot_code, undefined, { numeric: true });

const pillPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#E8C468] px-6 font-bold text-[#052B40] hover:bg-[#F0D184] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C468] focus-visible:ring-offset-2";
const pillGhostDark =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/70 px-6 font-bold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
const pillOutline =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-slate-300 bg-white px-5 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** True on large screens, where the details sit in a side panel instead of a dialog. */
function useIsLarge() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true
  );
}

function BoothTile({ slot, selected, onPick }: { slot: Slot; selected: boolean; onPick: () => void }) {
  const label = slot.company?.company_name || (isFree(slot) ? "Available" : isTaken(slot) ? "Taken" : "Reserved");
  return (
    <li className="flex">
      <button
        type="button"
        onClick={onPick}
        aria-pressed={selected}
        aria-label={`Booth ${slot.slot_code}, ${label}${slot.dimensions ? `, ${slot.dimensions}` : ""}`}
        className={cn(
          "flex min-h-[96px] flex-1 flex-col items-start justify-between gap-1 rounded-xl p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#E8C468] focus-visible:ring-offset-2",
          isTaken(slot) && "border border-[#052B40] bg-[#073A55] text-white",
          isFree(slot) && "border-2 border-emerald-600 bg-emerald-50 text-emerald-900",
          !isTaken(slot) && !isFree(slot) && "border-2 border-amber-700 bg-[repeating-linear-gradient(45deg,#FEF3C7_0_6px,#FDE68A_6px_12px)] text-amber-900",
          selected && "shadow-[0_0_0_3px_#fff,0_0_0_6px_#E8C468]"
        )}
      >
        <span className="font-mono text-[15px] font-bold">{slot.slot_code}</span>
        <span className="line-clamp-2 text-[13px] font-bold leading-snug">{label}</span>
        {slot.dimensions && <span className="text-xs opacity-80">{slot.dimensions}</span>}
      </button>
    </li>
  );
}

function BoothDetails({
  slot,
  area,
  bookingCardSlug,
  onBack,
  asDialog,
}: {
  slot: Slot;
  area: PublicFloorPlanArea;
  bookingCardSlug?: string;
  onBack: () => void;
  asDialog?: boolean;
}) {
  const Title = asDialog ? DialogTitle : "h3";
  const Desc = asDialog ? DialogDescription : "p";
  const price = formatBoothPrice(slot.price_amount, slot.currency);
  const facts = (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
      <dt className="text-slate-500">Hall</dt>
      <dd className="font-semibold">{area.name}</dd>
      {slot.dimensions && (
        <>
          <dt className="text-slate-500">Size</dt>
          <dd className="font-semibold">{slot.dimensions}</dd>
        </>
      )}
      {slot.slot_type && (
        <>
          <dt className="text-slate-500">Type</dt>
          <dd className="font-semibold">{slot.slot_type}</dd>
        </>
      )}
      {isFree(slot) && price && (
        <>
          <dt className="text-slate-500">Price</dt>
          <dd className="font-extrabold text-[#052B40]">{price}</dd>
        </>
      )}
    </dl>
  );
  const back = (
    <button type="button" onClick={onBack} className={cn(pillOutline, "w-full")}>
      Back to all booths
    </button>
  );

  if (isTaken(slot) && slot.company) {
    const logo = toFileSrc(slot.company.logo_url);
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          {logo ? (
            <img src={logo} alt="" className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1" />
          ) : (
            <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#073A55] font-extrabold text-white">
              {initials(slot.company.company_name)}
            </span>
          )}
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#FDF4DC] px-2.5 py-0.5 font-mono text-xs font-bold text-[#6B4A06]">Booth {slot.slot_code}</span>
            <Title className="mt-1 text-xl font-extrabold leading-tight text-[#052B40]">{slot.company.company_name}</Title>
            <Desc className="text-sm text-slate-600">
              {[slot.company.business_category, slot.company.country].filter(Boolean).join(" · ") || "Exhibitor"}
            </Desc>
          </div>
        </div>
        {slot.company.description && <p className="leading-relaxed text-slate-700">{slot.company.description}</p>}
        {facts}
        <Link
          href={`/exhibitors?q=${encodeURIComponent(slot.company.company_name)}`}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#073A55] px-5 font-bold text-white hover:bg-[#052B40]"
        >
          View their showcase <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        {back}
      </div>
    );
  }

  if (isFree(slot)) {
    return (
      <div className="flex flex-col gap-4">
        <span className="self-start rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">Available</span>
        <Title className="font-mono text-[26px] font-extrabold text-[#052B40]">Booth {slot.slot_code}</Title>
        <Desc className="sr-only">Details of booth {slot.slot_code}</Desc>
        {facts}
        {bookingCardSlug ? (
          <>
            <p className="text-sm leading-relaxed text-slate-600">
              Selecting opens the exhibitor registration with this booth filled in. It is held for you once you submit, and
              confirmed when your registration is approved.
            </p>
            <Link href={`/register?card=${encodeURIComponent(bookingCardSlug)}&booth=${encodeURIComponent(slot.slot_code)}`} className={pillPrimary}>
              Select booth {slot.slot_code} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            Booth selection opens soon.{" "}
            <Link href="/contact" className="font-semibold text-[#073A55] underline underline-offset-2">
              Contact the expo team
            </Link>{" "}
            to ask about this booth.
          </p>
        )}
        {back}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <span className="self-start rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-900">Reserved</span>
      <Title className="font-mono text-[26px] font-extrabold text-[#052B40]">Booth {slot.slot_code}</Title>
      <Desc className="text-sm leading-relaxed text-slate-600">
        Another company has selected this booth and their registration is being reviewed. If it is not approved, the booth becomes
        available again.
      </Desc>
      {facts}
      {back}
    </div>
  );
}

export default function BoothsPage() {
  const { data, isLoading, isError, refetch } = useGetPublicFloorPlanQuery();
  const areas = useMemo(() => data?.data?.areas ?? [], [data]);
  const facilities = data?.data?.facilities ?? [];
  const bookingCard = data?.data?.booking_card ?? null;
  const isLarge = useIsLarge();

  const [pickedArea, setPickedArea] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status>("ALL");
  const [selCode, setSelCode] = useState<string | null>(null);

  const area = areas.find((a) => a.id === pickedArea) || areas[0];
  const slots = useMemo(() => (area?.slots ?? []).slice().sort(byCode), [area]);
  const allSlots = areas.flatMap((a) => a.slots);
  const totalFree = allSlots.filter(isFree).length;

  const query = q.trim().toLowerCase();
  const matches = (s: Slot) => {
    if (status === "FREE" && !isFree(s)) return false;
    if (status === "TAKEN" && !isTaken(s)) return false;
    if (!query) return true;
    return [s.slot_code, s.slot_name, s.company?.company_name, s.company?.business_category]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(query);
  };
  const shown = slots.filter(matches);
  const filtering = !!query || status !== "ALL";
  const selected = slots.find((s) => s.slot_code === selCode) || null;
  const companies = slots.filter((s) => isTaken(s) && s.company).sort((a, b) => a.company!.company_name.localeCompare(b.company!.company_name));

  const pickArea = (id: string) => {
    setPickedArea(id);
    setSelCode(null);
  };

  const overview = area && (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl bg-[#052B40] p-5 text-white">
        <h3 className="text-lg font-extrabold">Select a booth</h3>
        <p className="leading-relaxed text-white/80">
          Pick a green booth to choose it for your company, or search for an exhibitor to find where they are.
        </p>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Booths", slots.length, false],
            ["Taken", slots.filter(isTaken).length, false],
            ["Free", slots.filter(isFree).length, true],
          ].map(([label, n, gold]) => (
            <div key={String(label)} className="rounded-xl bg-white/10 px-1 py-3">
              <dt className="text-xs text-white/70">{label}</dt>
              <dd className={cn("mt-1 text-2xl font-extrabold", gold && "text-[#E8C468]")}>{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      {companies.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="mb-2 text-[15px] font-extrabold text-[#052B40]">Exhibitors in this hall</h3>
          <ul className="flex flex-col">
            {companies.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelCode(s.slot_code)}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]"
                >
                  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#073A55] text-xs font-extrabold text-white">
                    {initials(s.company!.company_name)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{s.company!.company_name}</span>
                  <span className="rounded-full bg-[#FDF4DC] px-2 py-0.5 font-mono text-xs font-bold text-[#6B4A06]">{s.slot_code}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />

      <header className="relative overflow-hidden bg-[#052B40] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 15%, rgba(232,196,104,0.22), transparent 40%), radial-gradient(circle at 10% 90%, rgba(14,90,107,0.6), transparent 45%)",
          }}
        />
        <div className="relative mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pb-14 pt-[calc(var(--public-nav-h)+3rem)] sm:px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/event" className="-mx-2 inline-flex min-h-10 items-center rounded px-2 text-white/85 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#E8C468]">
                  Event
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li aria-current="page" className="font-semibold text-white">
                Booths
              </li>
            </ol>
          </nav>
          <h1 className="text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.08] tracking-[-0.02em]">Booths</h1>
          <p className="max-w-[680px] text-lg leading-relaxed text-white/85">
            Choose an available booth for your company. Select it to start your exhibitor registration and we hold it for you
            while we review.
          </p>
          {allSlots.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-sm">
              {[`${allSlots.length} booths`, `${totalFree} still available`, `${areas.length} ${areas.length === 1 ? "hall" : "halls"}`].map((t) => (
                <li key={t} className="rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white/90">
                  {t}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <a href="#booths" className={pillPrimary}>
              See available booths
            </a>
            <Link href="/exhibitors" className={pillGhostDark}>
              Exhibitor directory
            </Link>
          </div>
        </div>
      </header>

      {bookingCard && (
        <section aria-label="How booth selection works" className="mx-auto max-w-[1280px] px-4 pt-7 sm:px-6">
          <ol className="grid gap-3 md:grid-cols-3">
            {[
              ["Choose a booth", "Pick any green booth below."],
              ["Register as exhibitor", "The booth is filled in for you. It is held as soon as you submit."],
              ["We confirm it", "Once approved, the booth is yours and appears on your exhibitor profile."],
            ].map(([title, text], i) => (
              <li key={title} className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
                <span aria-hidden="true" className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#E8C468] font-extrabold text-[#052B40]">
                  {i + 1}
                </span>
                <span>
                  <b className="text-[#052B40]">{title}</b>
                  <br />
                  <span className="text-sm text-slate-600">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Hall tabs, search and status filter */}
      <div id="booths" className="z-10 mt-7 scroll-mt-[var(--public-nav-h)] border-y border-slate-200 bg-white shadow-[0_6px_16px_rgba(3,30,45,0.05)] md:sticky md:top-[var(--public-nav-h)]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-3.5 sm:px-6">
          {areas.length > 1 && (
            <div role="group" aria-label="Exhibition halls" className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {areas.map((a) => {
                const on = a.id === area?.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickArea(a.id)}
                    className={cn(
                      "flex min-h-14 shrink-0 flex-col items-start justify-center rounded-xl border px-4 py-2 text-left leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2",
                      on ? "border-[#073A55] bg-[#073A55] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="font-bold">{a.name}</span>
                    <span className="text-[13px] opacity-80">
                      {a.floor ? `${a.floor} · ` : ""}
                      {a.slots.filter(isFree).length} of {a.slots.length} free
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="booth-search" className="sr-only">
              Find a company or booth
            </label>
            <div className="relative w-full sm:max-w-[400px] sm:flex-[1_1_280px]">
              <Search className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="booth-search"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Company or booth code (e.g. A-07)"
                className="h-[46px] w-full rounded-full border border-slate-300 bg-white pl-[42px] pr-3.5 text-[15px] placeholder:text-slate-500 focus-visible:border-[#073A55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]/30"
              />
            </div>
            <div role="group" aria-label="Show booths" className="inline-flex rounded-full border border-slate-300 bg-slate-50 p-[3px]">
              {(
                [
                  ["ALL", "All", slots.length],
                  ["FREE", "Available", slots.filter(isFree).length],
                  ["TAKEN", "Taken", slots.filter(isTaken).length],
                ] as const
              ).map(([key, label, n]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={status === key}
                  onClick={() => setStatus(key)}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]",
                    status === key ? "bg-[#073A55] text-white" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {label} <span className="font-medium opacity-75">{n}</span>
                </button>
              ))}
            </div>
            <span aria-live="polite" className="text-sm text-slate-600 sm:ml-auto">
              {filtering ? `${shown.length} of ${slots.length} booths match` : `${slots.length} booths in this hall`}
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
        {isLoading ? (
          <p className="py-16 text-center text-slate-600">Loading booths…</p>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <p className="text-lg font-bold text-[#052B40]">Booths could not be loaded</p>
            <button type="button" onClick={() => void refetch()} className={pillOutline}>
              Try again
            </button>
          </div>
        ) : !area ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <p className="text-lg font-bold text-[#052B40]">Booths will be published soon</p>
            <p className="mt-2 text-slate-600">Check back later, or contact the expo team about exhibiting.</p>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section aria-labelledby="hall-h" className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="hall-h" className="text-2xl font-extrabold text-[#052B40]">
                  {area.name}
                </h2>
                <ul aria-label="Legend" className="flex flex-wrap gap-4 text-sm text-slate-700">
                  <li className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-4 w-4 rounded bg-[#073A55]" />
                    Taken
                  </li>
                  <li className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-4 w-4 rounded border-2 border-emerald-600 bg-emerald-50" />
                    Available
                  </li>
                  <li className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-4 w-4 rounded border-2 border-amber-700 bg-amber-100" />
                    Reserved
                  </li>
                </ul>
              </div>
              {area.description && <p className="text-slate-600">{area.description}</p>}

              {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
                  <p className="font-bold text-[#052B40]">No booths match</p>
                  <p className="text-slate-600">Try another company name or booth code.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setStatus("ALL");
                    }}
                    className={pillOutline}
                  >
                    Show all booths
                  </button>
                </div>
              ) : (
                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                  {shown.map((s) => (
                    <BoothTile key={s.id} slot={s} selected={s.slot_code === selCode} onPick={() => setSelCode(s.slot_code)} />
                  ))}
                </ul>
              )}
            </section>

            {/* Details: side panel on large screens */}
            <aside aria-live="polite" className="hidden lg:sticky lg:top-[calc(var(--public-nav-h)+160px)] lg:block">
              {selected ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_28px_rgba(3,30,45,0.08)]">
                  <BoothDetails slot={selected} area={area} bookingCardSlug={bookingCard?.slug} onBack={() => setSelCode(null)} />
                </div>
              ) : (
                overview
              )}
            </aside>
          </div>
        )}

        {/* Details: dialog on phones and tablets */}
        <Dialog open={!isLarge && !!selected} onOpenChange={(open) => !open && setSelCode(null)}>
          <DialogContent className={cn(BELOW_NAV_DIALOG, "sm:max-w-md")}>
            {selected && area && (
              <BoothDetails slot={selected} area={area} bookingCardSlug={bookingCard?.slug} onBack={() => setSelCode(null)} asDialog />
            )}
          </DialogContent>
        </Dialog>

        {facilities.length > 0 && (
          <section aria-labelledby="fac-h" className="mt-14">
            <h2 id="fac-h" className="mb-4 text-2xl font-extrabold text-[#052B40]">
              On-site facilities
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {facilities.map((f) => (
                <li key={f.id} className="flex flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-4">
                  <span className="font-bold leading-snug text-[#052B40]">{f.name}</span>
                  <span className="text-sm text-slate-600">{f.floor}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-14 flex flex-col items-start gap-5 rounded-3xl bg-[#052B40] p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-extrabold">Want a spot on the floor?</h2>
            <p className="mt-2 max-w-[560px] text-white/80">
              {totalFree > 0
                ? `${totalFree} ${totalFree === 1 ? "booth is" : "booths are"} still available. Choose one above, or let our team suggest the best spot for your company.`
                : "All booths are taken right now. Contact the expo team to join the waiting list."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {bookingCard && (
              <Link href={`/register?card=${encodeURIComponent(bookingCard.slug)}`} className={pillPrimary}>
                Register as exhibitor
              </Link>
            )}
            <Link href="/contact" className={pillGhostDark}>
              Talk to the expo team
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
