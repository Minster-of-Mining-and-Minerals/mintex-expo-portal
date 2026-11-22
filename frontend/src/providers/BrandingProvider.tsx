"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useGetPublicBrandingQuery } from "@/redux/api/brandingApi";
import { getFileUrl } from "@/utils/fileUrl";
import { brandingCssVars } from "@/lib/brandingTheme";

export type BrandingContextValue = {
  isLoading: boolean;
  /** True once saved branding has loaded (colours are only applied then). */
  hasBranding: boolean;
  primaryHex: string;
  accentHex: string;
  logoAttachmentId: string | null;
  /** Absolute URL for `<img src>`; null when no uploaded logo */
  logoSrc: string | null;
  /** Home page hero background image URL; null = plain hero */
  heroImageSrc: string | null;
  systemNameEn: string | null;
  systemNameAm: string | null;
  heroTaglineEn: string | null;
  heroTaglineAm: string | null;
  heroBadgeEn: string | null;
  heroBadgeAm: string | null;
  heroDescriptionEn: string | null;
  heroDescriptionAm: string | null;
};

const defaultValue: BrandingContextValue = {
  isLoading: true,
  hasBranding: false,
  primaryHex: "#d4af37",
  accentHex: "#000000",
  logoAttachmentId: null,
  logoSrc: null,
  heroImageSrc: null,
  systemNameEn: null,
  systemNameAm: null,
  heroTaglineEn: null,
  heroTaglineAm: null,
  heroBadgeEn: null,
  heroBadgeAm: null,
  heroDescriptionEn: null,
  heroDescriptionAm: null,
};

const BrandingContext = createContext<BrandingContextValue>(defaultValue);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, isFetching } = useGetPublicBrandingQuery();
  const branding = data?.data;
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Branding colours are no longer written onto <html> (that recoloured the whole
  // admin portal). Public / sign-in pages apply them locally with <BrandedArea>.

  const logoSrc = useMemo(() => {
    if (!hasMounted || !branding?.logo_file_path) return null;
    return getFileUrl(branding.logo_file_path);
  }, [hasMounted, branding?.logo_file_path]);

  const heroImageSrc = useMemo(() => {
    if (!hasMounted || !branding?.hero_image_file_path) return null;
    return getFileUrl(branding.hero_image_file_path);
  }, [hasMounted, branding?.hero_image_file_path]);

  const value = useMemo<BrandingContextValue>(() => {
    const active = hasMounted ? branding : null;
    return {
      isLoading: isLoading || isFetching,
      hasBranding: Boolean(active?.primary_hex && active?.accent_hex),
      primaryHex: active?.primary_hex ?? defaultValue.primaryHex,
      accentHex: active?.accent_hex ?? defaultValue.accentHex,
      logoAttachmentId: active?.logo_attachment_id ?? null,
      logoSrc,
      heroImageSrc,
      systemNameEn: active?.system_name_en ?? null,
      systemNameAm: active?.system_name_am ?? null,
      heroTaglineEn: active?.hero_tagline_en ?? null,
      heroTaglineAm: active?.hero_tagline_am ?? null,
      heroBadgeEn: active?.hero_badge_en ?? null,
      heroBadgeAm: active?.hero_badge_am ?? null,
      heroDescriptionEn: active?.hero_description_en ?? null,
      heroDescriptionAm: active?.hero_description_am ?? null,
    };
  }, [hasMounted, isLoading, isFetching, branding, logoSrc, heroImageSrc]);
  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): BrandingContextValue {
  return useContext(BrandingContext);
}

/**
 * Applies the admin-configured branding colours to its children only
 * (CSS variables on a `display: contents` wrapper, inherited down the DOM tree).
 * Use on public and sign-in pages; the admin portal keeps the design-system navy.
 */
export function BrandedArea({ children }: { children: ReactNode }) {
  const { hasBranding, primaryHex, accentHex } = useBranding();
  const style = useMemo(
    () =>
      hasBranding
        ? (brandingCssVars(primaryHex, accentHex) as CSSProperties)
        : undefined,
    [hasBranding, primaryHex, accentHex]
  );
  return (
    <div className="contents" style={style}>
      {children}
    </div>
  );
}
