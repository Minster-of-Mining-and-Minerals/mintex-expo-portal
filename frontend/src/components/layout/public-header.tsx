"use client";

import React from "react";
import LocaleSwitcher from "../LanguageSwitcher/LocaleSwitcher";
import { useBranding } from "@/providers/BrandingProvider";
import { ORG_NAME_AM, ORG_NAME_EN } from "@/lib/organizationBranding";

const PublicHeader = () => {
  const { logoSrc, systemNameAm, systemNameEn } = useBranding();
  const logo = logoSrc || "/logo-land.png";
  const lineAm = systemNameAm?.trim() || ORG_NAME_AM;
  const lineEn = systemNameEn?.trim() || ORG_NAME_EN;

  return (
    <header className="w-full z-20 bg-white/80 backdrop-blur-md shadow-md border-b border-gray-100 fixed top-0 left-0">
      <div className="mx-auto px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={logo}
            alt="Logo"
            width={40}
            height={40}
            className="object-contain h-10 w-10"
          />
          <div>
            <h1 className="text-base font-semibold text-golden-dark tracking-wide hidden sm:block">
              {lineAm}
            </h1>
            <h1 className="text-base font-semibold text-golden-dark tracking-wide -mt-[5px] hidden sm:block">
              {lineEn}
            </h1>
          </div>
        </div>

        <div className="flex items-center">
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
};

export default PublicHeader;
