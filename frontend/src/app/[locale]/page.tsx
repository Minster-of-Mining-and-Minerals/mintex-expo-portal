"use client";

import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import PublicHeader from "@/components/layout/public-header";
import { useBranding } from "@/providers/BrandingProvider";
import { PastRegistrationHomeLink } from "@/features/public-portal/PastRegistrationHomeLink";

export default function Home() {
  const t = useTranslations("HomePage");
  const locale = useLocale();
  const branding = useBranding();

  const badge =
    (locale === "am" ? branding.heroBadgeAm : branding.heroBadgeEn)?.trim() ||
    t("badge");
  const titleLine1 =
    (locale === "am" ? branding.systemNameAm : branding.systemNameEn)?.trim() ||
    t("heading.line1");
  const titleLine2 =
    (locale === "am" ? branding.heroTaglineAm : branding.heroTaglineEn)?.trim() ||
    t("heading.line2");
  const description =
    (locale === "am"
      ? branding.heroDescriptionAm
      : branding.heroDescriptionEn
    )?.trim() || t("description");

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-white relative overflow-hidden font-sans">
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-golden-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl" />
      </div>

      <PublicHeader />

      <main className="flex justify-center items-center min-h-screen z-10 relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-16">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-golden-dark text-sm font-medium mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-golden-dark opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-golden-dark" />
            </span>
            {badge}
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-4xl font-bold text-gray-900 leading-tight">
            {titleLine1}
            <span className="block text-primary mt-2">{titleLine2}</span>
          </h1>

          <p className="text-lg text-gray-600 max-w-3xl mx-auto mt-6 leading-relaxed">
            {description}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/browse-events"
              className="px-8 py-4 bg-primary text-white font-semibold rounded-xl border border-primary hover:bg-primary/90 transition-all duration-200 text-lg"
            >
              {t("actions.browseEvents")}
            </Link>
            <Link
              href="/login"
              className="px-8 py-4 bg-white text-primary font-semibold rounded-xl border border-primary/20 hover:border-primary/40 hover:bg-golden-metallic transition-all duration-200 text-lg"
            >
              {t("actions.checkEvent")}
            </Link>
            <Link
              href="/track-complaint"
              className="px-8 py-4 bg-white text-primary font-semibold rounded-xl border border-primary/20 hover:border-primary/40 hover:bg-golden-metallic transition-all duration-200 text-lg"
            >
              {t("actions.trackComplaint")}
            </Link>
            <PastRegistrationHomeLink />
          </div>
        </div>
      </main>
    </div>
  );
}
