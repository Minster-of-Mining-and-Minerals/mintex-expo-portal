/** Title size of a home page hero slide (stored as home_hero_slides.title_size). */
export type HeroTitleSize = "SM" | "MD" | "LG" | "XL";

export const HERO_TITLE_SIZES: { value: HeroTitleSize; label: string }[] = [
  { value: "SM", label: "Small" },
  { value: "MD", label: "Medium" },
  { value: "LG", label: "Large" },
  { value: "XL", label: "Extra large" },
];

/** Classes on the home page. LG is the original size. Phones stay readable at every size. */
export const HERO_TITLE_CLASS: Record<HeroTitleSize, string> = {
  SM: "text-3xl sm:text-4xl lg:text-5xl",
  MD: "text-3xl sm:text-5xl lg:text-6xl",
  LG: "text-4xl sm:text-5xl lg:text-7xl",
  XL: "text-4xl sm:text-6xl lg:text-8xl",
};

/** Same steps, scaled down for the admin preview. */
export const HERO_TITLE_PREVIEW_CLASS: Record<HeroTitleSize, string> = {
  SM: "text-base sm:text-lg",
  MD: "text-lg sm:text-xl",
  LG: "text-lg sm:text-2xl",
  XL: "text-xl sm:text-3xl",
};

export const toTitleSize = (v: string | null | undefined): HeroTitleSize =>
  v === "SM" || v === "MD" || v === "XL" ? v : "LG";
