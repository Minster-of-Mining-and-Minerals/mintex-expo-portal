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
    <BrandedArea>
      <div className="relative min-h-screen overflow-hidden bg-white">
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
      </div>
    </BrandedArea>
  );
}
