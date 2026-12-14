import { Link } from "@/i18n/navigation";

/*
 * Site footer for all public pages that use the site navbar (home, about, event,
 * speakers, exhibitors, booths, gallery, help, sponsor, register, browse events…).
 * Not used on standalone pages such as invitation cards and digital passes.
 */

const FOOTER_COLUMNS = [
  {
    title: "About",
    links: [
      { label: "About MINTEX", href: "/about" },
      { label: "Gallery", href: "/gallery" },
      { label: "Help & Contact", href: "/help" },
    ],
  },
  {
    title: "The Expo",
    links: [
      { label: "Event overview", href: "/event" },
      { label: "Speakers", href: "/speakers" },
      { label: "Exhibitors", href: "/exhibitors" },
      { label: "Booths", href: "/floor-plan" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#031E2D] px-4 pb-8 pt-16 text-white/85 sm:px-6">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
              <img src="/mintex/logo.png" alt="MINTEX Ethiopia" className="h-11 w-11 object-contain" />
            </span>
            <span className="font-semibold text-white">Ministry of Mines · የማዕድን ሚኒስቴር</span>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col items-start gap-0.5">
              <span className="mb-1.5 font-semibold text-golden-bright">{col.title}</span>
              {col.links.map((l) => (
                <Link key={l.href} href={l.href} className="inline-flex min-h-10 items-center rounded text-white/85 underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-golden-bright">
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-golden-bright">Stay informed</span>
            <label htmlFor="footer-email" className="text-sm">
              Don&apos;t miss our future updates. Subscribe to our newsletter.
            </label>
            <div className="flex gap-2">
              <input
                id="footer-email"
                type="email"
                placeholder="you@company.com"
                className="h-11 min-w-0 flex-1 rounded-md border border-white/30 bg-white/10 px-3 text-base text-white placeholder:text-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright md:text-sm"
              />
              <button
                type="button"
                className="h-11 rounded-md bg-golden-bright px-4 font-bold text-[#052B40] transition-colors hover:bg-golden-bright/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-white/15 pt-5 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} MINTEX Ethiopia. Ministry of Mines and Minerals. All rights reserved.</span>
          <span>Powered by WAFA</span>
        </div>
      </div>
    </footer>
  );
}
