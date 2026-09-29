/** Full legal / organization name (English). */
export const ORG_NAME_EN = "Mintex Expo";

/** Full organization name (Amharic). */
export const ORG_NAME_AM = "Mintex Expo";

/** Product name shown on the dashboard */
export const DASHBOARD_PRODUCT_NAME_EN = "Mintex Expo";

export const DASHBOARD_PRODUCT_NAME_AM = "Mintex Expo";

export const GOLDEN_MONDAY_PROGRAM = "Mintex Expo";

export const HERO_TAGLINE_EN = "Mintex Expo Event Management System";
export const HERO_TAGLINE_AM = "Mintex Expo ክስተት አስተዳደር ስርዓት";

export const HERO_BADGE_EN = "Official Mintex Expo Platform";

export const HERO_BADGE_AM = "ይፋዊ Mintex Expo ክስተት አስተዳደር እና አፈጻጸም ግምገማ መድረክ";

export const HERO_DESCRIPTION_EN =
  "A comprehensive digital platform for the Mintex Expo program to manage events, monitor implementation progress, and evaluate performance outcomes.";

export const HERO_DESCRIPTION_AM =
  "ለ Mintex Expo ፕሮግራም ክስተቶችን ለማስተዳደር፣ የአፈጻጸም ሂደትን ለመከታተል እና የውጤት ግምገማዎችን ለማድረግ የሚያስችል ሁለንተናዊ የዲጂታል መድረክ።";

export function getOrgDisplayName(locale: string): string {
  return locale === "am" ? ORG_NAME_AM : ORG_NAME_EN;
}

export function getDashboardProductName(locale: string): string {
  return locale === "am" ? DASHBOARD_PRODUCT_NAME_AM : DASHBOARD_PRODUCT_NAME_EN;
}

export function getHeroTagline(locale: string): string {
  return locale === "am" ? HERO_TAGLINE_AM : HERO_TAGLINE_EN;
}
