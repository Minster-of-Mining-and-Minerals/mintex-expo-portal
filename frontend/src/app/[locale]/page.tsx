"use client";

import PublicHeader from "@/components/layout/public-header";
import { BrandedArea } from "@/providers/BrandingProvider";
import {
  ClosingBand,
  HeroSlideshow,
  AboutSection,
  SiteFooter,
} from "@/features/public-portal/home/HomeOptionA";
import {
  ExhibitorPlaques,
  ExperienceSection,
  FeaturedSpeakers,
  PreviousEditions,
  SponsorRibbons,
  HomeFaqs,
  TakePartSection,
} from "@/features/public-portal/home/HomeSections";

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
          {/* Dates and countdown now live in the hero's info bar. Order: why → take part (cards + steps) → what happens → who you'll hear → who exhibits → past editions → partners */}
          <HeroSlideshow />
          <AboutSection />
          <TakePartSection />
          <ExperienceSection />
          <FeaturedSpeakers />
          <ExhibitorPlaques />
          <PreviousEditions />
          <SponsorRibbons />
          <HomeFaqs />
          <ClosingBand />
        </main>
        <SiteFooter />
      </BrandedArea>
    </div>
  );
}
