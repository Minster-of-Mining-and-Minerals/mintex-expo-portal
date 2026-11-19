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
import { Link } from "@/i18n/navigation";
import {
  Loader2,
  AlertTriangle,
  Calendar,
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
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
