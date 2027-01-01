"use client";

import { useLocale } from "next-intl";
import { useGetPublicBrandingQuery } from "@/redux/api/brandingApi";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";

export type PublicContact = {
  email: string | null;
  phone: string | null;
  address: string | null;
  isLoading: boolean;
};

function clean(v?: string | null) {
  const s = (v ?? "").trim();
  return s || null;
}

/** `tel:` link value: keep the leading + and digits only. */
export function telHref(phone: string) {
  return `tel:${phone.replace(/(?!^\+)[^\d]/g, "")}`;
}

/**
 * Public contact details for the website.
 * Source: Settings › Branding › Public contact details. When a field is empty there,
 * the published event's own contact email / phone is used. Anything still empty is null,
 * and callers hide it — the site never shows made-up details.
 */
export function usePublicContact(): PublicContact {
  const locale = useLocale();
  const { data: brandingResp, isLoading: brandingLoading } = useGetPublicBrandingQuery();
  const { data: overviewResp, isLoading: overviewLoading } = useGetPublicEventOverviewQuery();
  const b = brandingResp?.data;
  const ev = overviewResp?.data?.event;

  const addressEn = clean(b?.contact_address_en);
  const addressAm = clean(b?.contact_address_am);

  return {
    email: clean(b?.contact_email) ?? clean(ev?.contact_email),
    phone: clean(b?.contact_phone) ?? clean(ev?.contact_phone),
    address: (locale === "am" ? addressAm ?? addressEn : addressEn ?? addressAm) ?? null,
    isLoading: brandingLoading || overviewLoading,
  };
}
