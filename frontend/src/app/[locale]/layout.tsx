import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";

// Design system font: Noto Sans (Latin) + Noto Sans Ethiopic (Amharic) as fallback.
const fontLatin = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-latin",
  display: "swap",
});

const fontScript = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-script",
  display: "swap",
});
import ReduxProvider from "@/providers/ReduxProvider";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Toaster } from "@/components/ui/sonner";
import NextTopLoader from "nextjs-toploader";
import { BreadcrumbProvider } from "@/providers/BreadcrumbProvider";
import { SessionProvider } from "next-auth/react";
import AuthInitializer from "@/providers/AuthInitializer";
import { auth } from "@/auth";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

import { DASHBOARD_PRODUCT_NAME_EN } from "@/lib/organizationBranding";

export const metadata: Metadata = {
  title: { default: DASHBOARD_PRODUCT_NAME_EN, template: `%s | ${DASHBOARD_PRODUCT_NAME_EN}` },
  description: DASHBOARD_PRODUCT_NAME_EN,
  icons: {
    icon: [
      { url: "/favicon_io/favicon.ico" },
      { url: "/favicon_io/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon_io/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/favicon_io/apple-touch-icon.png",
  },
  manifest: "/favicon_io/site.webmanifest",
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  const [session, messages] = await Promise.all([auth(), getMessages()]);

  return (
    <html lang={locale}>
      <body
        className={`${fontLatin.variable} ${fontScript.variable} font-sans antialiased`}
      >
        <NextTopLoader showSpinner={false} />

        <SessionProvider session={session}>
          <ReduxProvider>
            <NextIntlClientProvider locale={locale} messages={messages}>
              <BreadcrumbProvider>
                <AuthInitializer>{children}</AuthInitializer>
              </BreadcrumbProvider>
            </NextIntlClientProvider>
          </ReduxProvider>
        </SessionProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
