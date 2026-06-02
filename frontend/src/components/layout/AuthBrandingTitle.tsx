"use client";

import { useLocale } from "next-intl";
import {
  getDashboardProductName,
  getOrgDisplayName,
} from "@/lib/organizationBranding";

type AuthBrandingTitleProps = {
  className?: string;
};

/** Login / auth screens: full bureau name + ALDAB Golden Monday product line. */
export function AuthBrandingTitle({ className }: AuthBrandingTitleProps) {
  const locale = useLocale();
  return (
    <div className={className}>
      <p className="text-sm font-medium text-[#0C4A6E]/80 mb-2">
        {getOrgDisplayName(locale)}
      </p>
      <h1 className="text-2xl sm:text-3xl font-semibold text-center text-[#0C4A6E] leading-snug">
        {getDashboardProductName(locale)}
      </h1>
    </div>
  );
}
