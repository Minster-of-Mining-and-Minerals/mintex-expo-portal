"use strict";

/** Full legal / organization name (English). */
const ORG_NAME_EN =
  "Addis Ababa Land Development and Administration Bureau";

/** Full organization name (Amharic). */
const ORG_NAME_AM = "የአዲስ አበባ መሬት ልማትና አስተዳደር ቢሮ";

/** Product name shown on the dashboard (includes ALDAB acronym). */
const DASHBOARD_PRODUCT_NAME_EN =
  "ALDAB Golden Monday Event Management System";

const DASHBOARD_PRODUCT_NAME_AM =
  "ALDAB ጎልድን ሰኞ ክስተት አስተዳደር ስርዓት";

/** Program name within the product. */
const GOLDEN_MONDAY_PROGRAM = "Golden Monday";

const HERO_TAGLINE_EN = "Golden Monday Event Management System";
const HERO_TAGLINE_AM = "ጎልድን ሰኞ ክስተት አስተዳደር ስርዓት";

const HERO_BADGE_EN =
  "Official ALDAB Golden Monday Event Management & Performance Evaluation Platform";
const HERO_BADGE_AM =
  "ይፋዊ ALDAB ጎልድን ሰኞ ክስተት አስተዳደር እና አፈጻጸም ግምገማ መድረክ";

const HERO_DESCRIPTION_EN =
  "A comprehensive digital platform for the Addis Ababa Land Development and Administration Bureau Golden Monday program to manage events, monitor implementation progress, and evaluate performance outcomes.";

const HERO_DESCRIPTION_AM =
  "ለየአዲስ አበባ መሬት ልማትና አስተዳደር ቢሮ ጎልድን ሰኞ ፕሮግራም ክስተቶችን ለማስተዳደር፣ የአፈጻጸም ሂደትን ለመከታተል እና የውጤት ግምገማዎችን ለማድረግ የሚያስችል ሁለንተናዊ የዲጂታል መድረክ።";

const DEFAULT_APP_NAME = DASHBOARD_PRODUCT_NAME_EN;

const DEFAULT_BRANDING_COPY = {
  system_name_en: ORG_NAME_EN,
  system_name_am: ORG_NAME_AM,
  hero_tagline_en: HERO_TAGLINE_EN,
  hero_tagline_am: HERO_TAGLINE_AM,
  hero_badge_en: HERO_BADGE_EN,
  hero_badge_am: HERO_BADGE_AM,
  hero_description_en: HERO_DESCRIPTION_EN,
  hero_description_am: HERO_DESCRIPTION_AM,
};

module.exports = {
  ORG_NAME_EN,
  ORG_NAME_AM,
  DASHBOARD_PRODUCT_NAME_EN,
  DASHBOARD_PRODUCT_NAME_AM,
  GOLDEN_MONDAY_PROGRAM,
  HERO_TAGLINE_EN,
  HERO_TAGLINE_AM,
  HERO_BADGE_EN,
  HERO_BADGE_AM,
  HERO_DESCRIPTION_EN,
  HERO_DESCRIPTION_AM,
  DEFAULT_APP_NAME,
  DEFAULT_BRANDING_COPY,
};
