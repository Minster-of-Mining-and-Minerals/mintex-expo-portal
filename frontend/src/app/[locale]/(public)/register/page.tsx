"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import PublicHeader from "@/components/layout/public-header";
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
import { Link } from "@/i18n/navigation";
import {
  Loader2,
  AlertTriangle,
  Calendar,
  Award,
  Check,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const cardSlugParam = searchParams.get("card");

  // Fetch all published cards to provide tab switching
  const { data: cards = [], isLoading: cardsLoading } = useGetPublicRegistrationCardsQuery();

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

  const levelParam = searchParams.get("level");
  const isSponsorshipCard =
    activeSlug === "sponsor-registration" ||
    activeCardData?.form?.category === "Sponsorship" ||
    !!levelParam;

  // If level query parameter is present, fetch the authoritative sponsorship level configuration
  const {
    data: selectedLevelData,
    isLoading: levelLoading,
  } = useGetPublicSponsorshipLevelBySlugQuery(levelParam || "", {
    skip: !levelParam,
  });

  // Fetch available published sponsorship levels if user is on sponsorship card
  const {
    data: allSponsorshipLevels = [],
    isLoading: allLevelsLoading,
  } = useGetPublicSponsorshipLevelsQuery(undefined, {
    skip: !isSponsorshipCard,
  });

  return (
    <div className="min-h-screen bg-gray-50 font-sans relative" style={{ fontFamily: "Poppins, sans-serif" }}>
      <PublicHeader />
      <div className="pt-[72px]" />

      {/* Hero Section */}
      <div
        className="relative h-[35vh] min-h-[260px] flex items-center justify-center bg-cover bg-center"
        style={{ backgroundImage: "url('/mintex/constract.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/70 to-black/60 z-10" />
        <div className="relative z-20 text-center px-4 w-full max-w-[1200px] flex flex-col items-center mt-6">
          <span className="bg-[#b88f14] text-white text-xs uppercase px-3.5 py-1 rounded-full font-semibold tracking-wider mb-3">
            Mintex Ethiopia 2025
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-3 tracking-tight drop-shadow-sm">
            {activeCardData?.title || "Event Registration"}
          </h1>
          <p className="text-gray-300 text-sm md:text-base font-normal max-w-2xl mx-auto drop-shadow-sm leading-relaxed">
            {activeCardData?.short_description ||
              "Select your participation category and complete the dynamic registration form below."}
          </p>
        </div>
      </div>

      <main className="max-w-[1000px] mx-auto px-4 py-12">
        {/* Registration Categories Selector (Tabs) */}
        {!cardsLoading && cards.length > 1 && (
          <div className="mb-10">
            <div className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-3 text-center sm:text-left">
              Registration Categories
            </div>
            <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
              {cards.map((c) => {
                const isActive = c.slug === activeSlug;
                return (
                  <Link
                    key={c.id}
                    href={`/register?card=${c.slug}`}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer shadow-sm ${
                      isActive
                        ? "bg-[#2F4858] text-white shadow-md shadow-[#2F4858]/20 scale-[1.02]"
                        : "bg-white text-gray-700 hover:bg-gray-100/80 border border-gray-200"
                    }`}
                  >
                    <DynamicIcon name={c.icon} className="w-4 h-4 shrink-0 text-[#b88f14]" />
                    <span>{c.title}</span>
                    {c.badge_text && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          isActive
                            ? "bg-[#b88f14] text-white"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {c.badge_text}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Loading State */}
        {(cardsLoading || (activeSlug && cardDataLoading)) && (
          <div className="bg-white p-16 rounded-3xl shadow-xl border border-gray-100 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-10 h-10 text-[#b88f14] animate-spin mb-4" />
            <h3 className="text-lg font-bold text-[#2F4858]">Loading Form Configuration...</h3>
            <p className="text-sm text-gray-500 mt-1">Retrieving dynamic form fields and validation rules</p>
          </div>
        )}

        {/* Error / No Cards State */}
        {!cardsLoading && !cardDataLoading && (cardDataError || !activeCardData) && (
          <div className="bg-white p-12 rounded-3xl shadow-xl border border-gray-100 text-center max-w-lg mx-auto">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-[#2F4858]">Registration Unavailable</h3>
            <p className="text-sm text-gray-600 mt-2">
              The selected registration form is currently not published or accepting submissions.
            </p>
            <div className="mt-6">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2F4858] text-white text-sm font-semibold hover:bg-[#1e2f3a] transition"
              >
                Return to About Page
              </Link>
            </div>
          </div>
        )}

        {/* Active Card Form Render */}
        {activeCardData && (
          <div className="bg-white p-6 sm:p-10 md:p-14 rounded-3xl shadow-2xl border border-gray-100 relative overflow-hidden">
            {/* Top gold bar */}
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#b88f14] via-[#dfb636] to-[#b88f14]" />

            {/* Form Header Info */}
            <div className="mb-8 pb-6 border-b border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#b88f14] bg-[#b88f14]/10 px-3 py-1 rounded-full">
                  <DynamicIcon name={activeCardData.icon} className="w-3.5 h-3.5" />
                  {activeCardData.form?.category || "Official Registration"}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                    activeCardData.availability.is_open
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activeCardData.availability.is_open ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {activeCardData.availability.label}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2F4858]">
                {activeCardData.form?.title || activeCardData.title}
              </h2>

              {activeCardData.detailed_description && (
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  {activeCardData.detailed_description}
                </p>
              )}
            </div>

            {/* Selected Sponsorship Level Summary (Prompt Requirement 6.1) */}
            {isSponsorshipCard && selectedLevelData && (
              <div className="mb-10 bg-gradient-to-br from-[#0D1F3C] to-[#162a4d] text-white rounded-3xl p-6 sm:p-8 border-2 border-[#b88f14]/40 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#b88f14]/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-5 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-[#b88f14]/40 flex items-center justify-center text-[#ffbd67]">
                      <DynamicIcon name={selectedLevelData.icon || "Award"} className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#ffbd67] bg-[#b88f14]/20 px-2.5 py-0.5 rounded-full inline-block mb-1">
                        Selected Sponsorship Package
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                        {selectedLevelData.name}
                      </h3>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-xs uppercase tracking-wider text-amber-200/80 font-semibold mb-0.5">
                      Authoritative Required Payment
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-[#ffbd67] tracking-tight">
                      {selectedLevelData.currency} {Number(selectedLevelData.amount).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Selected Benefits Preview */}
                {selectedLevelData.benefits && selectedLevelData.benefits.length > 0 && (
                  <div className="mb-5">
                    <div className="text-xs uppercase tracking-wider text-amber-200/80 font-bold mb-3 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#ffbd67]" />
                      Package Privileges & Inclusions:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {selectedLevelData.benefits.map((b, i) => (
                        <div key={b.id || i} className="flex items-start gap-2 text-xs text-amber-100/90 bg-white/5 p-2 rounded-xl border border-white/5">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="leading-snug">{b.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Payment Terms & Change Level Link */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10 text-xs">
                  {selectedLevelData.payment_terms ? (
                    <div className="text-amber-100/75 max-w-lg">
                      <span className="font-bold text-[#ffbd67]">Payment Terms: </span>
                      {selectedLevelData.payment_terms}
                    </div>
                  ) : (
                    <div className="text-amber-100/60">
                      Payment verification is managed following official application review.
                    </div>
                  )}

                  <Link
                    href="/sponsor"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffbd67] hover:text-white transition cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Change Sponsorship Level
                  </Link>
                </div>
              </div>
            )}

            {/* If on sponsorship card but no level has been selected yet */}
            {isSponsorshipCard && !selectedLevelData && (
              <div className="mb-10 bg-amber-50/80 border-2 border-dashed border-[#b88f14]/50 rounded-3xl p-6 sm:p-8 text-center">
                <Award className="w-10 h-10 text-[#b88f14] mx-auto mb-3" />
                <h3 className="text-lg sm:text-xl font-bold text-[#2F4858]">
                  Select a Sponsorship Level to Proceed
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-lg mx-auto">
                  A sponsorship level must be selected to determine your package benefits, pricing, and corporate recognition tier.
                </p>

                {allSponsorshipLevels.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2.5 justify-center">
                    {allSponsorshipLevels.map((lvl) => (
                      <Link
                        key={lvl.id}
                        href={`/register?card=sponsor-registration&level=${lvl.slug}`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#b88f14]/40 text-xs font-bold text-[#2F4858] hover:bg-[#b88f14] hover:text-white transition shadow-sm"
                      >
                        <DynamicIcon name={lvl.icon || "Award"} className="w-3.5 h-3.5 text-[#b88f14]" />
                        <span>{lvl.name}</span>
                        <span className="text-[10px] text-gray-500 font-mono">
                          ({lvl.currency} {Number(lvl.amount).toLocaleString()})
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-4">
                  <Link
                    href="/sponsor"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b88f14] hover:underline"
                  >
                    Explore all packages and privileges on Sponsorship Page →
                  </Link>
                </div>
              </div>
            )}

            {/* Form Availability Check */}
            {!activeCardData.availability.is_open ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center">
                <Calendar className="w-12 h-12 text-amber-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-amber-900">
                  {activeCardData.availability.label}
                </h3>
                <p className="text-sm text-amber-700 mt-1 max-w-md mx-auto">
                  Registrations for this category are currently unavailable. Please check back later or explore other open categories.
                </p>
              </div>
            ) : (
              <DynamicFormRenderer
                schema={activeCardData.form.schema}
                cardId={activeCardData.id}
                cardTitle={activeCardData.title}
                sponsorshipLevelId={selectedLevelData?.id}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
