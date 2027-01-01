import { useMemo } from "react";
import { useGetPublicPastEditionsQuery, type PastEdition } from "@/redux/api/websiteApi";
import { toFileSrc } from "@/utils/fileUrl";

/**
 * Past editions come from the admin (Website › Past editions) through the public API.
 * Uploaded files are "uploads/..." (served by the backend); images shipped with the site
 * start with "/" and full web addresses are used as they are.
 */
export type GalleryEvent = { id: string; name: string; description: string; images: string[] };

export function mediaSrc(path?: string | null): string | undefined {
  if (!path) return undefined;
  return path.startsWith("/") && !path.startsWith("//") ? path : toFileSrc(path);
}

const toEvent = (e: PastEdition): GalleryEvent => ({
  id: String(e.year),
  name: e.title,
  description: e.description ?? "",
  images: (e.images ?? []).map((p) => mediaSrc(p)).filter((p): p is string => Boolean(p)),
});

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/** Published editions, newest first, plus the home section settings. */
export function usePastEditions() {
  const query = useGetPublicPastEditionsQuery();
  const payload = query.data?.data;

  return useMemo(() => {
    const editionsNewestFirst = (payload?.editions ?? []).map(toEvent).sort((a, b) => Number(b.id) - Number(a.id));
    // Oldest first, so the first published year is the 1st edition.
    const chronological = [...editionsNewestFirst].reverse();
    const editionNumber = (id: string) => chronological.findIndex((e) => e.id === id) + 1;
    const editionLabel = (id: string) => {
      const n = editionNumber(id);
      return n > 0 ? `${ordinal(n)} edition` : "Edition";
    };
    return {
      editionsNewestFirst,
      chronological,
      editionLabel,
      totalPhotos: editionsNewestFirst.reduce((sum, e) => sum + e.images.length, 0),
      settings: payload?.settings ?? null,
      isLoading: query.isLoading,
      isError: query.isError,
      refetch: query.refetch,
    };
  }, [payload, query.isLoading, query.isError, query.refetch]);
}

/** First sentence of a description, for teasers. */
export function firstSentence(text: string) {
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim();
}
