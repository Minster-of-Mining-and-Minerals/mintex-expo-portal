"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";

/** Full-screen photo viewer. Arrow keys move, Esc closes. */
export function Lightbox({
  images,
  title,
  index,
  onClose,
  onIndexChange,
}: {
  images: string[];
  title: string;
  index: number;
  onClose: () => void;
  onIndexChange: (i: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const total = images.length;

  const go = useCallback(
    (step: number) => onIndexChange((index + step + total) % total),
    [index, total, onIndexChange]
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const btn =
    "inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-[#E8C468] hover:text-[#052B40] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photos`}
      className="fixed inset-0 z-[2000] flex flex-col bg-[#031E2D]/95 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0 text-white">
          <p className="truncate text-sm font-bold">{title}</p>
          <p className="text-xs font-semibold tabular-nums text-[#E8C468]">
            Photo {index + 1} of {total}
          </p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={btn}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-20">
        {failed[index] ? (
          <div
            className="flex aspect-[4/3] w-full max-w-3xl flex-col items-center justify-center gap-3 rounded-[18px] bg-[#073A55] text-white/70"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageOff className="size-9" aria-hidden="true" />
            <span className="text-sm font-semibold">This photo could not be loaded</span>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={images[index]}
            src={images[index]}
            alt={`${title}, photo ${index + 1}`}
            onClick={(e) => e.stopPropagation()}
            onError={() => setFailed((f) => ({ ...f, [index]: true }))}
            className="max-h-full max-w-full rounded-[14px] object-contain shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
          />
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              className={`${btn} absolute left-3 top-1/2 -translate-y-1/2 sm:left-6`}
            >
              <ChevronLeft className="size-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              className={`${btn} absolute right-3 top-1/2 -translate-y-1/2 sm:right-6`}
            >
              <ChevronRight className="size-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-5" onClick={(e) => e.stopPropagation()}>
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              onClick={() => onIndexChange(i)}
              className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-[8px] bg-[#0B4766] transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E8C468]/50 ${
                i === index ? "ring-2 ring-[#E8C468]" : "opacity-50 hover:opacity-100"
              }`}
            >
              {!failed[i] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" loading="lazy" className="size-full object-cover" onError={() => setFailed((f) => ({ ...f, [i]: true }))} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
