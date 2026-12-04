"use client";

import PublicHeader from "@/components/layout/public-header";
import { BrandedArea } from "@/providers/BrandingProvider";
import {
  ClosingBand,
  FeatureBands,
  HeroSlideshow,
  IntroBand,
  NumbersBand,
  ParticipateSection,
  PartnersGrid,
  PillarsSection,
  SiteFooter,
  TaglineBand,
} from "@/features/public-portal/home/HomeOptionA";

/**
 * Public home page — design "Option A · FMF-inspired, Statement".
 * The hero is an admin-managed slideshow (Settings › Branding › Home page hero).
 * The floating navbar sits over the hero, so the hero clears it itself (no spacer).
 */
export default function Home() {
  return (
    // The real container comes first: Next.js scrolls a page's first element into view on
    // navigation, and BrandedArea is `display: contents` (no box), which made it jump to the footer.
    <div className="relative min-h-screen overflow-hidden bg-white">
      <BrandedArea>
        <PublicHeader />
        <main>
          <HeroSlideshow />
          <IntroBand />
          <TaglineBand />
          <NumbersBand />
          <PillarsSection />
          <ParticipateSection />
          <FeatureBands />
          <PartnersGrid />
          <ClosingBand />
        </main>
        <SiteFooter />
      </BrandedArea>
    </div>
  );
}
