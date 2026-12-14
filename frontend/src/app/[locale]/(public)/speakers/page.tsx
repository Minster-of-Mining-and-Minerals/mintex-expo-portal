"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { useGetPublicSpeakersQuery } from "@/redux/api/eventManagementApi";
import type { SpeakerItem } from "@/redux/types/eventManagement";
import { ArrowLeft, Search } from "lucide-react";
import { SpeakerCard, SpeakerProfileDialog } from "@/features/public-portal/event/speakerUi";

const CATEGORIES = ["Keynote Speaker", "Panelist", "Moderator", "Industry Expert", "Presenter"];

export default function SpeakersPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerItem | null>(null);

  // Filtered list (search and category are applied by the server, as before)
  const { data: response, isFetching } = useGetPublicSpeakersQuery({
    search: search || undefined,
    category: selectedCategory !== "ALL" ? selectedCategory : undefined,
  });
  const speakers = response?.data || [];

  // Unfiltered list, for the totals on the filter buttons
  const { data: allResp } = useGetPublicSpeakersQuery();
  const all = allResp?.data || [];
  const countOf = (cat: string) => (cat === "ALL" ? all.length : all.filter((s) => s.category === cat).length);
  const filters = ["ALL", ...CATEGORIES].filter(
    (c) => c === "ALL" || c === selectedCategory || all.length === 0 || countOf(c) > 0
  );

  const clear = () => {
    setSearch("");
    setSelectedCategory("ALL");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />

      <header className="bg-[#052B40] text-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pb-14 pt-[calc(var(--public-nav-h)+3rem)] sm:px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/event" className="-mx-2 inline-flex min-h-10 items-center rounded px-2 text-white/85 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#E8C468]">
                  Event
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li aria-current="page" className="font-semibold text-white">
                Speakers
              </li>
            </ol>
          </nav>
          <h1 className="text-[clamp(36px,5vw,56px)] font-extrabold leading-[1.08] tracking-[-0.02em]">Speakers</h1>
          <p className="max-w-[680px] text-lg leading-relaxed text-white/85">
            Everyone speaking at MINTEX Expo: keynote speakers, panelists and moderators. Open a profile to see their
            sessions.
          </p>
        </div>
      </header>

      {/* Search and filters stay below the navbar while scrolling */}
      <div className="z-10 border-b md:sticky md:top-[var(--public-nav-h)] border-slate-200 bg-white shadow-[0_6px_16px_rgba(3,30,45,0.05)]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6">
          <label htmlFor="spk-search" className="sr-only">
            Search speakers
          </label>
          <div className="relative w-full sm:max-w-[380px] sm:flex-[1_1_280px]">
            <Search className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              id="spk-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, title or organisation"
              className="h-[46px] w-full rounded-full border border-slate-300 bg-white pl-[42px] pr-3.5 text-[15px] text-slate-900 placeholder:text-slate-500 focus-visible:border-[#073A55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]/30"
            />
          </div>
          <div
            role="group"
            aria-label="Filter speakers"
            className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {filters.map((c) => {
              const on = selectedCategory === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelectedCategory(c)}
                  className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2 ${
                    on ? "border-[#073A55] bg-[#073A55] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {c === "ALL" ? "All speakers" : c} <span className="font-medium opacity-75">{countOf(c)}</span>
                </button>
              );
            })}
          </div>
          <span aria-live="polite" className="ml-auto text-sm text-slate-600">
            Showing {speakers.length} of {all.length}
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12">
        {isFetching && speakers.length === 0 ? (
          <p className="py-16 text-center text-slate-600">Loading speakers…</p>
        ) : speakers.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-[#052B40]">No speakers match your search</p>
            <p className="text-slate-600">Try another name, or show all categories.</p>
            {(search || selectedCategory !== "ALL") && (
              <button
                type="button"
                onClick={clear}
                className="min-h-11 rounded-full border-[1.5px] border-[#073A55] bg-white px-[18px] font-bold text-[#073A55] hover:bg-[#E8F0F4]"
              >
                Clear search and filters
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-[22px] lg:grid-cols-4">
            {speakers.map((s) => (
              <SpeakerCard key={s.id} speaker={s} onOpen={() => setSelectedSpeaker(s)} />
            ))}
          </ul>
        )}

        <div className="mt-12 flex justify-center">
          <Link
            href="/event"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-[#073A55] px-6 font-bold text-[#073A55] hover:bg-[#E8F0F4]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to the event
          </Link>
        </div>
      </main>

      <SpeakerProfileDialog speaker={selectedSpeaker} onClose={() => setSelectedSpeaker(null)} />
      <SiteFooter />
    </div>
  );
}
