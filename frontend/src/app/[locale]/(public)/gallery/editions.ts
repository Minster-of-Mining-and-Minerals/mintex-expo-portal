import { galleryEvents } from "./data";

export type GalleryEvent = (typeof galleryEvents)[number];

/** Editions oldest first, so the 2022 expo is the 1st edition. */
const chronological = [...galleryEvents].sort((a, b) => a.id.localeCompare(b.id));

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export function editionNumber(id: string) {
  return chronological.findIndex((e) => e.id === id) + 1;
}

export function editionLabel(id: string) {
  const n = editionNumber(id);
  return n > 0 ? `${ordinal(n)} edition` : "Edition";
}

/** Newest first, as shown on the gallery. */
export const editionsNewestFirst = [...chronological].reverse();

export const totalPhotos = galleryEvents.reduce((sum, e) => sum + e.images.length, 0);

/** First sentence of a description, for teasers. */
export function firstSentence(text: string) {
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim();
}
