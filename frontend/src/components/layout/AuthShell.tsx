"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useLocale } from "next-intl";

import { getDashboardProductName, getHeroTagline } from "@/lib/organizationBranding";
import { cn } from "@/lib/utils";
import { useBranding } from "@/providers/BrandingProvider";

/** Text fields on the sign-in pages: 48px tall, same border and focus ring everywhere. */
export const authInputClass = "h-12 px-3.5 text-base md:text-base";

interface AuthShellProps {
  title: ReactNode;
  description?: ReactNode;
  backLabel?: string;
  onBack: () => void;
  backTone?: "default" | "danger";
  children: ReactNode;
}

/**
 * Layout shared by login, forgot password and change password.
 * Desktop: brand panel beside the form. Phones: a slim brand bar, so the form is on screen straight away.
 */
export function AuthShell({
  title,
  description,
  backLabel = "Back",
  onBack,
  backTone = "default",
  children,
}: AuthShellProps) {
  const locale = useLocale();
  const { logoSrc } = useBranding();
  const product = getDashboardProductName(locale);

  return (
    <div className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative isolate flex items-center gap-4 overflow-hidden bg-[#052B40] px-4 py-4 text-white sm:px-8 lg:flex-col lg:items-start lg:justify-between lg:p-12">
        <Image
          src="/mintex/mining-trucks.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="-z-20 hidden object-cover object-[60%_center] lg:block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden bg-[linear-gradient(180deg,rgba(5,43,64,0.82)_0%,rgba(5,43,64,0.6)_45%,rgba(5,43,64,0.96)_100%)] lg:block"
        />
        <div className="shrink-0 rounded-xl bg-white p-2 lg:rounded-2xl lg:p-4">
          {/* The logo can come from the admin branding settings (any host), so next/image isn't used. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc || "/logo-mom.png"} alt="Ministry of Mines" className="h-11 w-auto lg:h-28" />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight lg:text-4xl lg:tracking-tight">{product}</p>
          <p className="mt-0.5 text-sm text-white/80 lg:mt-3 lg:max-w-sm lg:text-lg">{getHeroTagline(locale)}</p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col px-4 pb-10 pt-4 sm:px-8 lg:px-12 lg:pt-8">
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "-ml-3 inline-flex min-h-11 items-center gap-2 self-start rounded-full px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
            backTone === "danger" ? "text-red-700 hover:bg-red-50" : "text-primary hover:bg-slate-100"
          )}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </button>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-start pt-6 sm:pt-10 lg:justify-center lg:pt-0">
          <h1 className="text-2xl font-bold tracking-tight text-[#052B40] sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 text-base leading-relaxed text-slate-600">{description}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

/** Show / hide button that sits inside a password field (the field needs `pr-12`). */
export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const Icon = shown ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Hide password" : "Show password"}
      className="absolute right-0.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}
