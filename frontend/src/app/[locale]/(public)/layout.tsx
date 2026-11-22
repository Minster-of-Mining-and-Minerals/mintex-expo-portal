import { BrandedArea } from "@/providers/BrandingProvider";

/**
 * Public pages — no sidebar, no auth gate (middleware allows anonymous access).
 * Used for event invitation cards and other public features.
 * Admin-configured branding colours apply here only (see BrandedArea).
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <BrandedArea>{children}</BrandedArea>;
}
