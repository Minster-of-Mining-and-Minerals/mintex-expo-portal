"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DynamicFormRenderer } from "@/components/registration/DynamicFormRenderer";
import { DynamicIcon } from "@/components/registration/DynamicIcon";
import {
  useGetPublicRegistrationCardsQuery,
  useGetPublicRegistrationCardBySlugQuery,
} from "@/redux/api/registrationApi";
import {
  useGetPublicSponsorshipLevelsQuery,
  useGetPublicSponsorshipLevelBySlugQuery,
} from "@/redux/api/sponsorshipApi";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Loader2, AlertTriangle, Calendar, Award, Check, ArrowLeft, Mail, Phone } from "lucide-react";

const fmtDate = (iso?: string | null, withYear = true) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
};

const fmtRange = (start?: string, end?: string) => {
  if (!start) return "";
  if (!end || start.slice(0, 10) === end.slice(0, 10)) return fmtDate(start);
  const s = new Date(start);
  const e = new Date(end);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    return `${s.getDate()}–${fmtDate(end)}`;
  }
  return `${fmtDate(start, s.getFullYear() !== e.getFullYear())} – ${fmtDate(end)}`;
};

const statusTone = (isOpen?: boolean) => (isOpen ? "text-emerald-700" : "text-amber-700");
const statusDot = (isOpen?: boolean) => (isOpen ? "bg-emerald-500" : "bg-amber-500");
/** The API labels open cards "Register Now" (a button text); show it as a status. */
const statusLabel = (a?: { status?: string; label: string }) => (a?.status === "OPEN" ? "Open" : a?.label || "");

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const cardSlugParam = searchParams.get("card");

  // Fetch all published cards to provide tab switching
  const { data: cards = [], isLoading: cardsLoading } = useGetPublicRegistrationCardsQuery();

  // Event facts for the hero (dates, venue, contacts)
  const { data: overviewResp } = useGetPublicEventOverviewQuery();
  const event = overviewResp?.data?.event;

  // Find active card slug: from query param or first published card
  const activeSlug = useMemo(() => {
    if (cardSlugParam && cards.some((c) => c.slug === cardSlugParam)) {
      return cardSlugParam;
    }
    return cards.length > 0 ? cards[0].slug : cardSlugParam || "";
  }, [cardSlugParam, cards]);

  // Fetch the active card + its assigned dynamic form definition
  const {
    data: activeCardData,
    isLoading: cardDataLoading,
    error: cardDataError,
  } = useGetPublicRegistrationCardBySlugQuery(activeSlug, {
    skip: !activeSlug,
  });

  const activeListCard = cards.find((c) => c.slug === activeSlug);
  const otherOpenCard = cards.find((c) => c.slug !== activeSlug && c.availability?.is_open);

  const levelParam = searchParams.get("level");
  const isSponsorshipCard =
    activeSlug === "sponsor-registration" ||
    activeCardData?.form?.category === "Sponsorship" ||
    !!levelParam;

  // If level query parameter is present, fetch the authoritative sponsorship level configuration
  const { data: selectedLevelData } = useGetPublicSponsorshipLevelBySlugQuery(levelParam || "", {
    skip: !levelParam,
  });

  // Fetch available published sponsorship levels if user is on sponsorship card
  const { data: allSponsorshipLevels = [] } = useGetPublicSponsorshipLevelsQuery(undefined, {
    skip: !isSponsorshipCard,
  });

  const eventDates = fmtRange(event?.start_date, event?.end_date);
  const eventYear = event?.start_date ? new Date(event.start_date).getFullYear() : null;
  const closesOn = fmtDate(activeListCard?.closing_date);
  const heroFacts = [
    eventDates && { label: "Event dates", value: eventDates },
    event?.venue && { label: "Venue", value: event.venue },
    closesOn && { label: "Registration closes", value: closesOn, accent: true },
  ].filter(Boolean) as { label: string; value: string; accent?: boolean }[];

  // ─── Help box (under the section rail) ────────────────────────────────
  const helpBox =
    event?.contact_email || event?.contact_phone ? (
      <div className="rounded-[18px] bg-[#052B40] p-5 text-white">
        <div className="text-base font-extrabold">Need help?</div>
        <p className="mb-3 mt-1.5 text-sm leading-relaxed text-white/80">
          Contact the registration desk if anything in the form is unclear.
        </p>
        {event?.contact_email && (
          <a
            href={`mailto:${event.contact_email}`}
            className="flex items-center gap-2 break-all py-0.5 text-[15px] font-bold text-[#E8C468] hover:underline"
          >
            <Mail className="size-4 shrink-0" aria-hidden="true" />
            {event.contact_email}
          </a>
        )}
        {event?.contact_phone && (
          <a
            href={`tel:${event.contact_phone.replace(/\s+/g, "")}`}
            className="flex items-center gap-2 py-0.5 text-[15px] font-bold text-[#E8C468] hover:underline"
          >
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            {event.contact_phone}
          </a>
        )}
      </div>
    ) : null;

  // ─── Form card header (title, availability, sponsorship package) ──────
  const formHeader = activeCardData ? (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 pb-6 pt-7 sm:px-9">
        <div className="min-w-0">
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FBF5E3] px-3 py-1 text-xs font-bold text-[#8B6A0E]">
            <DynamicIcon name={activeCardData.icon} className="size-3.5" />
            {activeCardData.form?.category || "Official Registration"}
          </span>
          <h2 className="text-2xl font-extrabold text-[#052B40]">
            {activeCardData.form?.title || activeCardData.title}
          </h2>
          {activeCardData.detailed_description && (
            <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate-600">
              {activeCardData.detailed_description}
            </p>
          )}
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold",
            activeCardData.availability.is_open
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          )}
        >
          <span aria-hidden="true" className={cn("size-2 rounded-full", statusDot(activeCardData.availability.is_open))} />
          {statusLabel(activeCardData.availability)}
          {activeCardData.availability.is_open && closesOn ? ` · closes ${fmtDate(activeListCard?.closing_date, false)}` : ""}
        </span>
      </div>

      {/* Selected sponsorship package */}
      {isSponsorshipCard && selectedLevelData && (
        <div className="mx-5 mt-7 rounded-2xl bg-[#052B40] p-5 text-white sm:mx-9 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl border border-[#E8C468]/40 bg-white/10 text-[#E8C468]">
                <DynamicIcon name={selectedLevelData.icon || "Award"} className="size-6" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.06em] text-[#E8C468]">Selected package</div>
                <div className="text-xl font-extrabold">{selectedLevelData.name}</div>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-white/70">Package price</div>
              <div className="text-xl font-extrabold tabular-nums text-[#E8C468]">
                {selectedLevelData.currency} {Number(selectedLevelData.amount).toLocaleString()}
              </div>
            </div>
          </div>

          {selectedLevelData.benefits && selectedLevelData.benefits.length > 0 && (
            <ul className="mt-5 grid gap-2 md:grid-cols-2">
              {selectedLevelData.benefits.map((b, i) => (
                <li key={b.id || i} className="flex items-start gap-2 text-sm text-white/90">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#E8C468]" aria-hidden="true" />
                  <span className="leading-snug">{b.title}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/10 pt-4 text-sm sm:flex-row sm:items-center">
            <p className="max-w-lg text-white/75">
              {selectedLevelData.payment_terms ? (
                <>
                  <span className="font-bold text-[#E8C468]">Payment terms: </span>
                  {selectedLevelData.payment_terms}
                </>
              ) : (
                "Payment details are shared after your application is reviewed."
              )}
            </p>
            <Link
              href="/sponsor"
              className="inline-flex shrink-0 items-center gap-1.5 font-bold text-[#E8C468] hover:text-white"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Change package
            </Link>
          </div>
        </div>
      )}

      {/* Sponsorship card without a level yet */}
      {isSponsorshipCard && !selectedLevelData && (
        <div className="mx-5 mt-7 rounded-2xl border-2 border-dashed border-[#E8C468] bg-[#FBF5E3] p-6 text-center sm:mx-9">
          <Award className="mx-auto mb-3 size-10 text-[#8B6A0E]" aria-hidden="true" />
          <h3 className="text-lg font-extrabold text-[#052B40]">Choose a sponsorship package to continue</h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
            The package sets your benefits, price and recognition level.
          </p>
          {allSponsorshipLevels.length > 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {allSponsorshipLevels.map((lvl) => (
                <Link
                  key={lvl.id}
                  href={`/register?card=sponsor-registration&level=${lvl.slug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#E8C468] bg-white px-4 text-sm font-bold text-[#052B40] transition hover:bg-[#073A55] hover:text-white"
                >
                  <DynamicIcon name={lvl.icon || "Award"} className="size-4 text-[#8B6A0E]" />
                  {lvl.name}
                  <span className="font-mono text-xs font-medium opacity-70">
                    {lvl.currency} {Number(lvl.amount).toLocaleString()}
                  </span>
                </Link>
              ))}
            </div>
          )}
          <Link href="/sponsor" className="mt-4 inline-block text-sm font-bold text-[#073A55] hover:underline">
            Compare all packages →
          </Link>
        </div>
      )}
    </>
  ) : null;

  return (
    <div className="relative min-h-screen bg-[#F4F6F8] font-sans">
      <PublicHeader />
      <div className="public-nav-spacer" aria-hidden="true" />

      {/* Hero */}
      <header className="bg-[radial-gradient(circle_at_85%_20%,rgba(232,196,104,0.18),transparent_45%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] px-4 pb-28 pt-12 text-white sm:px-6 sm:pt-16">
        <div className="mx-auto grid max-w-[1200px] items-end gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#E8C468] sm:text-sm">
              {event?.title || (eventYear ? `MINTEX Expo ${eventYear}` : "MINTEX Expo")} · Registration
            </span>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              {activeCardData?.title || "Event registration"}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              {activeCardData?.short_description || "Choose how you take part, then complete the form below."}
            </p>
          </div>
          {heroFacts.length > 0 && (
            <dl className="grid gap-px overflow-hidden rounded-2xl border border-white/15 bg-white/15">
              {heroFacts.map((f) => (
                <div key={f.label} className="flex justify-between gap-4 bg-[#052B40]/60 px-5 py-3.5">
                  <dt className="text-sm text-white/70">{f.label}</dt>
                  <dd className={cn("text-right font-bold", f.accent && "text-[#E8C468]")}>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <main className="relative mx-auto -mt-20 max-w-[1248px] px-4 pb-20 sm:px-6">
        {/* Registration categories */}
        {!cardsLoading && cards.length > 1 && (
          <section aria-labelledby="register-categories" className="mb-7">
            <h2 id="register-categories" className="sr-only">
              Registration categories
            </h2>
            <div
              className={cn(
                "grid gap-4 sm:grid-cols-2",
                cards.length >= 4 ? "lg:grid-cols-4" : cards.length === 3 ? "lg:grid-cols-3" : ""
              )}
            >
              {cards.map((c) => {
                const isActive = c.slug === activeSlug;
                const open = c.availability?.is_open;
                return (
                  <Link
                    key={c.id}
                    href={`/register?card=${c.slug}`}
                    scroll={false}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-2.5 rounded-[18px] sm:min-h-[188px] border-2 bg-white p-5 shadow-[0_10px_28px_rgba(3,30,45,0.08)] transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/60",
                      isActive
                        ? "border-[#E8C468] shadow-[0_0_0_4px_rgba(232,196,104,0.25),0_10px_28px_rgba(3,30,45,0.1)]"
                        : "border-transparent hover:border-[#E8C468]/70",
                      !open && !isActive && "opacity-85"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex size-11 items-center justify-center rounded-xl",
                          isActive ? "bg-[#073A55] text-[#E8C468]" : "bg-[#E7EEF3] text-[#073A55]"
                        )}
                      >
                        <DynamicIcon name={c.icon} className="size-5" />
                      </span>
                      {c.badge_text && (
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-bold",
                            isActive ? "bg-[#E8C468] text-[#052B40]" : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {c.badge_text}
                        </span>
                      )}
                    </span>
                    <span className="text-lg font-extrabold text-[#052B40]">{c.title}</span>
                    {c.short_description && (
                      <span className="hidden text-sm leading-relaxed text-slate-600 sm:line-clamp-2">{c.short_description}</span>
                    )}
                    {c.availability && (
                      <span className={cn("mt-auto inline-flex items-center gap-2 text-[13px] font-bold", statusTone(open))}>
                        <span aria-hidden="true" className={cn("size-2 rounded-full", statusDot(open))} />
                        {statusLabel(c.availability)}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Loading State */}
        {(cardsLoading || (activeSlug && cardDataLoading)) && (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-slate-200 bg-white p-16 text-center shadow-[0_10px_28px_rgba(3,30,45,0.06)]">
            <Loader2 className="mb-4 size-10 animate-spin text-[#073A55]" aria-hidden="true" />
            <h3 className="text-lg font-extrabold text-[#052B40]">Loading the registration form…</h3>
          </div>
        )}

        {/* Error / No Cards State */}
        {!cardsLoading && !cardDataLoading && (cardDataError || !activeCardData) && (
          <div className="mx-auto max-w-lg rounded-[20px] border border-slate-200 bg-white p-12 text-center shadow-[0_10px_28px_rgba(3,30,45,0.06)]">
            <AlertTriangle className="mx-auto mb-4 size-12 text-amber-600" aria-hidden="true" />
            <h3 className="text-xl font-extrabold text-[#052B40]">Registration unavailable</h3>
            <p className="mt-2 text-[15px] text-slate-600">
              The selected registration form is not published or is not accepting submissions.
            </p>
            <Link
              href="/about"
              className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#073A55] px-6 font-bold text-white transition hover:bg-[#052B40]"
            >
              Return to About page
            </Link>
          </div>
        )}

        {/* Active card */}
        {activeCardData &&
          (!activeCardData.availability.is_open ? (
            <section className="rounded-[20px] border border-slate-200 bg-white px-6 py-14 text-center shadow-[0_10px_28px_rgba(3,30,45,0.06)]">
              <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#FBF5E3] text-[#8B6A0E]">
                <Calendar className="size-8" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-2xl font-extrabold text-[#052B40]">{activeCardData.availability.label}</h2>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-slate-600">
                Registrations for this category are currently unavailable. Please check back later or explore other
                open categories.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {otherOpenCard && (
                  <Link
                    href={`/register?card=${otherOpenCard.slug}`}
                    scroll={false}
                    className="inline-flex min-h-12 items-center rounded-full bg-[#073A55] px-6 font-bold text-white transition hover:bg-[#052B40]"
                  >
                    Register as {otherOpenCard.title}
                  </Link>
                )}
                {event?.contact_email && (
                  <a
                    href={`mailto:${event.contact_email}`}
                    className="inline-flex min-h-12 items-center rounded-full border-[1.5px] border-[#073A55] px-6 font-bold text-[#073A55] transition hover:bg-slate-50"
                  >
                    Contact the organisers
                  </a>
                )}
              </div>
            </section>
          ) : (
            <DynamicFormRenderer
              variant="page"
              header={formHeader}
              aside={helpBox}
              schema={activeCardData.form.schema}
              cardId={activeCardData.id}
              cardTitle={activeCardData.title}
              sponsorshipLevelId={selectedLevelData?.id}
              boothPreset={searchParams.get("booth") || undefined}
            />
          ))}
      </main>
      <SiteFooter />
    </div>
  );
}
