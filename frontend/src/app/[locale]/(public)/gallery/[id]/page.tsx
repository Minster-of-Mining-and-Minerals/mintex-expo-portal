"use client";

import { use, useState } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, Expand } from "lucide-react";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { GalleryPhoto } from "../GalleryPhoto";
import { Lightbox } from "../Lightbox";
import { usePastEditions } from "../editions";

/**
 * Lead photo is 2×2, the rest 1×1; the photos in the last row are widened so the
 * grid always ends flush (4 columns from sm, 2 columns on phones).
 */
function spanFor(i: number, n: number) {
  if (i === 0) return "col-span-2 aspect-[4/3] sm:row-span-2";
  const classes: string[] = [];
  if ((n - 1) % 2 === 1 && i === n - 1) classes.push("col-span-2 aspect-[2/1]");
  const lastRow = (n + 3) % 4; // tiles in the last 4-column row
  const fromEnd = n - 1 - i; // 0 = last photo
  if (lastRow === 1 && fromEnd === 0) classes.push("sm:col-span-4");
  if (lastRow === 2 && fromEnd < 2) classes.push("sm:col-span-2");
  if (lastRow === 3 && fromEnd === 0) classes.push("sm:col-span-2");
  return classes.join(" ");
}

export default function GalleryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { editionsNewestFirst, editionLabel, isLoading, isError, refetch } = usePastEditions();
  const event = editionsNewestFirst.find((e) => e.id === id);
  const [open, setOpen] = useState<number | null>(null);

  if (isLoading || isError) {
    return (
      <div className="min-h-screen bg-[#F5F7F9] font-sans text-slate-800">
        <PublicHeader />
        <main className="mx-auto max-w-[1248px] px-4 pb-20 pt-[calc(var(--public-nav-h)+3rem)] sm:px-6">
          {isLoading ? (
            <div aria-busy="true" aria-label="Loading photos" className="h-[420px] animate-pulse rounded-[24px] bg-white motion-reduce:animate-none" />
          ) : (
            <div role="alert" className="flex flex-col items-start gap-4 rounded-[24px] border border-slate-200 bg-white p-8">
              <p className="text-lg font-extrabold text-[#052B40]">These photos couldn&apos;t load</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex min-h-11 items-center rounded-full bg-[#052B40] px-6 font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                Try again
              </button>
            </div>
          )}
        </main>
        <SiteFooter />
      </div>
    );
  }
  if (!event) notFound();

  const pos = editionsNewestFirst.findIndex((e) => e.id === event.id);
  const newer = pos > 0 ? editionsNewestFirst[pos - 1] : null;
  const older = pos >= 0 && pos < editionsNewestFirst.length - 1 ? editionsNewestFirst[pos + 1] : null;

  return (
    <div className="min-h-screen bg-[#F5F7F9] font-sans text-slate-800">
      <PublicHeader />

      {/* Hero */}
      <header className="bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] pb-28 pt-[calc(var(--public-nav-h)+2rem)] text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <Link
            href="/gallery"
            className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            All editions
          </Link>
          <p className="mt-8 text-sm font-extrabold uppercase tracking-[0.08em] text-[#E8C468]">
            {editionLabel(event.id)} · {event.id}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{event.name}</h1>
          <p className="mt-4 inline-flex items-center gap-2 text-lg text-white/80">
            <Camera className="size-5" aria-hidden="true" />
            {event.images.length} photos from the expo
          </p>
        </div>
      </header>

      <main className="relative mx-auto -mt-16 max-w-[1248px] px-4 pb-20 sm:px-6">
        {/* Overview */}
        <section className="grid gap-6 rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_10px_28px_rgba(3,30,45,0.08)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:p-10">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#8B6A0E]">About this edition</p>
            <p className="mt-3 max-w-[70ch] text-base leading-relaxed text-slate-600 sm:text-lg">{event.description}</p>
          </div>
          <div className="flex flex-col gap-3 lg:border-l lg:border-slate-200 lg:pl-6">
            <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-slate-500">Other editions</p>
            {editionsNewestFirst
              .filter((e) => e.id !== event.id)
              .map((e) => (
                <Link
                  key={e.id}
                  href={`/gallery/${e.id}`}
                  className="group flex items-center gap-3 rounded-[14px] p-2 transition hover:bg-[#FBF3DC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
                >
                  <GalleryPhoto src={e.images[0] ?? ""} alt="" className="size-12 shrink-0 rounded-[10px]" />
                  <span className="min-w-0">
                    <span className="block font-extrabold text-[#052B40]">{e.id}</span>
                    <span className="block text-xs font-semibold text-slate-500">
                      {editionLabel(e.id)} · {e.images.length} photos
                    </span>
                  </span>
                  <ArrowRight className="ml-auto size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#073A55]" aria-hidden="true" />
                </Link>
              ))}
          </div>
        </section>

        {/* Photos */}
        <div className="mb-6 mt-14 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#8B6A0E]">Photos</p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#052B40] sm:text-[28px]">Highlights from {event.id}</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(0)}
            className="hidden min-h-[48px] items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-[#073A55] transition hover:border-[#073A55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 sm:inline-flex"
          >
            <Expand className="size-4" aria-hidden="true" />
            View as slideshow
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:auto-rows-[220px] sm:grid-cols-4 sm:gap-4 lg:auto-rows-[260px]">
          {event.images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1} of ${event.images.length}`}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-[18px] shadow-[0_10px_28px_rgba(3,30,45,0.08)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/60 sm:aspect-auto",
                spanFor(i, event.images.length)
              )}
            >
              <GalleryPhoto
                src={src}
                alt={`${event.name}, photo ${i + 1}`}
                eager={i < 2}
                className="absolute inset-0"
                imgClassName="transition-transform duration-500 group-hover:scale-105"
              />
              <span className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-[#031E2D]/70 via-transparent to-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                  <Expand className="size-3.5" aria-hidden="true" />
                  {i + 1} / {event.images.length}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Prev / next edition */}
        <nav aria-label="More editions" className="mt-14 grid gap-4 sm:grid-cols-2">
          {older ? (
            <Link
              href={`/gallery/${older.id}`}
              className="group flex items-center gap-4 rounded-[18px] border border-slate-200 bg-white p-5 shadow-[0_10px_28px_rgba(3,30,45,0.06)] transition hover:border-[#E8C468] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              <ArrowLeft className="size-5 shrink-0 text-[#073A55] transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              <span>
                <span className="block text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500">Earlier edition</span>
                <span className="block font-extrabold text-[#052B40]">{older.name}</span>
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {newer && (
            <Link
              href={`/gallery/${newer.id}`}
              className="group flex items-center justify-end gap-4 rounded-[18px] border border-slate-200 bg-white p-5 text-right shadow-[0_10px_28px_rgba(3,30,45,0.06)] transition hover:border-[#E8C468] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              <span>
                <span className="block text-xs font-extrabold uppercase tracking-[0.08em] text-slate-500">Later edition</span>
                <span className="block font-extrabold text-[#052B40]">{newer.name}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-[#073A55] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          )}
        </nav>
      </main>

      <SiteFooter />

      {open !== null && (
        <Lightbox images={event.images} title={event.name} index={open} onClose={() => setOpen(null)} onIndexChange={setOpen} />
      )}
    </div>
  );
}
