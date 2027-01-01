import { BrandedArea } from "@/providers/BrandingProvider";

/**
 * Sign-in pages (login, forgot / change password).
 * Admin-configured branding colours apply here only (see BrandedArea).
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <BrandedArea>{children}</BrandedArea>;
}
