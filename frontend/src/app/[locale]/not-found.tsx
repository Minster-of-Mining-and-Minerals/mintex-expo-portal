import { Compass } from "lucide-react";
import { Link } from "@/i18n/navigation";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BrandedArea } from "@/providers/BrandingProvider";

export const metadata = { title: "Page not found" };

/** Public 404: unknown addresses, and admin pages opened without signing in. */
export default function NotFound() {
  return (
    <BrandedArea>
      <div className="relative flex min-h-screen flex-col bg-[#F4F6F8] font-sans text-slate-800">
        <PublicHeader />
        <main
          id="main-content"
          className="flex flex-1 items-center bg-[radial-gradient(circle_at_80%_15%,rgba(232,196,104,0.22),transparent_42%),linear-gradient(135deg,#052B40_0%,#073A55_100%)] px-4 pb-24 pt-[calc(var(--public-nav-h)+4rem)] text-white sm:px-6"
        >
          <div className="mx-auto flex w-full max-w-[1200px] flex-col items-start gap-6">
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-golden-bright">
              <Compass className="size-4" aria-hidden="true" />
              Error 404
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">Page not found</h1>
            <p className="max-w-xl text-lg leading-relaxed text-white/85">
              The page you are looking for does not exist or has moved. Check the address, or start again from the home page.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex h-12 items-center rounded-full bg-golden-bright px-6 font-bold text-[#052B40] outline-none transition-colors hover:bg-[#f0d488] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073A55]"
              >
                Go to the home page
              </Link>
              <Link
                href="/help"
                className="inline-flex h-12 items-center rounded-full border-2 border-white/75 px-6 font-bold text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-golden-bright"
              >
                Help &amp; Contact
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    </BrandedArea>
  );
}
