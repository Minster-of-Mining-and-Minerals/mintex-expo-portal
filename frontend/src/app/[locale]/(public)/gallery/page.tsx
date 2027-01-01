"use client";

import { useState } from "react";
import { ArrowRight, Camera, Images } from "lucide-react";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { GalleryPhoto } from "./GalleryPhoto";
import { Lightbox } from "./Lightbox";
import { usePastEditions, type GalleryEvent } from "./editions";

const MOSAIC_SIZE = 5;

function EditionSection({
  event,
  label,
  onOpen,
  flip,
}: {
  event: GalleryEvent;
  label: string;
  onOpen: (i: number) => void;
  flip: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = event.images.slice(0, MOSAIC_SIZE);
  const more = event.images.length - shown.length;

  return (
    <section
      id={`edition-${event.id}`}
      aria-labelledby={`edition-${event.id}-title`}
      className="scroll-mt-32 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(3,30,45,0.08)]"
    >
      <div className={cn("grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", flip && "lg:[&>*:first-child]:order-2")}>
        {/* Text */}
        <div className="flex flex-col p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-5xl font-extrabold leading-none tracking-tight text-[#073A55] tabular-nums">{event.id}</span>
            <span className="rounded-full bg-[#FBF3DC] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.08em] text-[#8B6A0E]">
              {label}
            </span>
          </div>
          <h2 id={`edition-${event.id}-title`} className="mt-4 text-2xl font-extrabold text-[#052B40] sm:text-[28px]">
            {event.name}
          </h2>
          <p className={cn("mt-3 text-base leading-relaxed text-slate-600", !expanded && "line-clamp-5")}>{event.description}</p>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="-mx-2 mt-1 min-h-11 self-start rounded px-2 text-sm font-bold text-[#073A55] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
          >
            {expanded ? "Show less" : "Read more"}
          </button>

          <div className="mt-auto flex flex-wrap items-center gap-4 pt-8">
            <Link
              href={`/gallery/${event.id}`}
              className="group inline-flex min-h-[54px] items-center gap-2 rounded-full bg-[#E8C468] px-7 font-extrabold text-[#052B40] transition hover:bg-[#F0D27F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              View all {event.images.length} photos
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
              <Camera className="size-4" aria-hidden="true" />
              {event.images.length} photos
            </span>
          </div>
        </div>

        {/* Mosaic */}
        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-2 sm:grid-cols-4 sm:grid-rows-2 lg:min-h-[460px]">
          {shown.map((src, i) => {
            const isLead = i === 0;
            const isLast = i === shown.length - 1 && more > 0;
            return (
              <button
                key={src + i}
                type="button"
                onClick={() => onOpen(i)}
                aria-label={`Open ${event.name} photo ${i + 1}`}
                className={cn(
                  "group relative overflow-hidden rounded-[14px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/60",
                  isLead ? "col-span-2 aspect-[4/3] sm:row-span-2 sm:aspect-auto" : "aspect-[4/3] sm:aspect-auto"
                )}
              >
                <GalleryPhoto
                  src={src}
                  alt={`${event.name}, photo ${i + 1}`}
                  className="absolute inset-0"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
                {isLast && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center bg-[#052B40]/90 text-white">
                    <span className="text-2xl font-extrabold">+{more}</span>
                    <span className="text-xs font-semibold">more photos</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function GalleryPage() {
  const [viewer, setViewer] = useState<{ event: GalleryEvent; index: number } | null>(null);
  const { editionsNewestFirst, editionLabel, totalPhotos, isLoading, isError, refetch } = usePastEditions();
  const years = editionsNewestFirst.map((e) => e.id);
  const span = years.length ? `${years[years.length - 1]}–${years[0]}` : "";

  return (
    <div className="min-h-screen bg-[#F5F7F9] font-sans text-slate-800">
      <PublicHeader />

      {/* Hero */}
      <header className="bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] pb-28 pt-[calc(var(--public-nav-h)+3rem)] text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#E8C468]">Gallery</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            MINTEX in pictures, edition by edition
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">
            Relive the exhibitions, ministerial visits, symposiums and deals from every MINTEX Ethiopia so far.
          </p>

          <dl className="mt-10 grid max-w-xl grid-cols-3 gap-4">
            {[
              { k: "Editions", v: isLoading ? "–" : String(years.length) },
              { k: "Photos", v: isLoading ? "–" : String(totalPhotos) },
              { k: "Years", v: isLoading ? "–" : span || "–" },
            ].map((s) => (
              <div key={s.k} className="border-l-2 border-[#E8C468] pl-4">
                <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-white/60">{s.k}</dt>
                <dd className="mt-1 text-2xl font-extrabold tabular-nums">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <main className="relative mx-auto -mt-16 max-w-[1248px] px-4 pb-20 sm:px-6">
        {isLoading ? (
          <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading editions">
            {[0, 1].map((i) => (
              <div key={i} className="h-[460px] animate-pulse rounded-[24px] bg-white shadow-[0_10px_28px_rgba(3,30,45,0.08)] motion-reduce:animate-none" />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="flex flex-col items-start gap-4 rounded-[24px] border border-slate-200 bg-white p-8 shadow-[0_10px_28px_rgba(3,30,45,0.08)]">
            <p className="text-lg font-extrabold text-[#052B40]">The gallery couldn&apos;t load</p>
            <p className="text-slate-600">Check your connection and try again.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex min-h-11 items-center rounded-full bg-[#052B40] px-6 font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              Try again
            </button>
          </div>
        ) : editionsNewestFirst.length === 0 ? (
          <div className="rounded-[24px] border border-slate-200 bg-white p-8 text-center shadow-[0_10px_28px_rgba(3,30,45,0.08)]">
            <Images className="mx-auto size-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-lg font-extrabold text-[#052B40]">Photos are on their way</p>
            <p className="mt-1 text-slate-600">Photos from past editions will appear here soon.</p>
          </div>
        ) : (
          <>
          {/* Jump to edition */}
          <nav
            aria-label="Jump to an edition"
            className="sticky top-[calc(var(--public-nav-h,72px)+12px)] z-20 mb-8 flex items-center gap-2 overflow-x-auto rounded-full border border-slate-200 bg-white/95 p-2 shadow-[0_10px_28px_rgba(3,30,45,0.08)] backdrop-blur"
          >
            <span className="hidden shrink-0 items-center gap-2 pl-3 pr-1 text-sm font-bold text-slate-500 sm:inline-flex">
              <Images className="size-4" aria-hidden="true" />
              Jump to
            </span>
            {editionsNewestFirst.map((e) => (
              <a
                key={e.id}
                href={`#edition-${e.id}`}
                className="shrink-0 rounded-full px-4 py-2 text-sm font-extrabold text-[#073A55] transition hover:bg-[#FBF3DC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
              >
                {e.id}
                <span className="ml-1.5 font-semibold text-slate-400">· {e.images.length}</span>
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-8">
            {editionsNewestFirst.map((event, i) => (
              <EditionSection key={event.id} event={event} flip={i % 2 === 1} label={editionLabel(event.id)} onOpen={(index) => setViewer({ event, index })} />
            ))}
          </div>
          </>
        )}

        {/* CTA */}
        <section className="mt-16 flex flex-col items-start justify-between gap-6 rounded-[24px] bg-[radial-gradient(circle_at_85%_20%,rgba(232,196,104,0.25),transparent_45%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] p-8 text-white sm:p-10 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#E8C468]">Next edition</p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Be in the next set of photos</h2>
            <p className="mt-2 max-w-xl text-white/75">Register as a visitor, book a booth or become a sponsor.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex min-h-[54px] items-center gap-2 rounded-full bg-[#E8C468] px-7 font-extrabold text-[#052B40] transition hover:bg-[#F0D27F] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              Register now
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="inline-flex min-h-[54px] items-center rounded-full border border-white/30 px-7 font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50"
            >
              About MINTEX
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />

      {viewer && (
        <Lightbox
          images={viewer.event.images}
          title={viewer.event.name}
          index={viewer.index}
          onClose={() => setViewer(null)}
          onIndexChange={(index) => setViewer((v) => (v ? { ...v, index } : v))}
        />
      )}
    </div>
  );
}
