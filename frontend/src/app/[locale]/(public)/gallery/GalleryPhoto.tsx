"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** External event photo with a branded placeholder when the file can't be loaded. */
export function GalleryPhoto({
  src,
  alt,
  className,
  imgClassName,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // The image may finish (or fail) before React hydrates and attaches onLoad/onError.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      if (img.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    }
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-[#0B4766]", className)}>
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_75%_20%,rgba(232,196,104,0.18),transparent_55%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] text-white/60">
          <ImageOff className="size-7" aria-hidden="true" />
          <span className="text-xs font-semibold">Photo unavailable</span>
        </div>
      ) : (
        // External URLs aren't configured for next/image, so a plain img is used.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn("absolute inset-0 size-full object-cover transition-opacity duration-300", loaded ? "opacity-100" : "opacity-0", imgClassName)}
        />
      )}
    </div>
  );
}
