"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useGetPublicPortalConfigQuery } from "@/redux/api/portalSettingsApi";

export function PastRegistrationHomeLink() {
  const t = useTranslations("HomePage");
  const { data } = useGetPublicPortalConfigQuery();

  if (data?.data?.past_event_registration_enabled !== true) {
    return null;
  }

  return (
    <Link
      href="/golden-monday/past-registration"
      className="px-8 py-4 bg-white text-primary font-semibold rounded-xl border border-primary/20 hover:border-primary/40 hover:bg-golden-metallic transition-all duration-200 text-lg"
    >
      {t("actions.pastRegistration")}
    </Link>
  );
}
