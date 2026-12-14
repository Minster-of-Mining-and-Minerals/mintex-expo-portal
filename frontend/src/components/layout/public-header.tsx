"use client";

import React, { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useBranding } from "@/providers/BrandingProvider";
import { ORG_NAME_AM, ORG_NAME_EN } from "@/lib/organizationBranding";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NavLink = { href: string; label: string };
type NavGroup = { label: string; href?: string; items?: NavLink[] };

/** Grouped so the navbar never overflows: 4 top-level items instead of 10. */
const NAV_GROUPS: NavGroup[] = [
  { label: "Home", href: "/" },
  {
    label: "Event",
    items: [
      { href: "/event", label: "Event Overview" },
      { href: "/speakers", label: "Speakers" },
      { href: "/exhibitors", label: "Exhibitors" },
      { href: "/floor-plan", label: "Booths" },
    ],
  },
  {
    label: "Get Involved",
    items: [
      { href: "/register", label: "Register" },
      { href: "/sponsor", label: "Sponsor" },
    ],
  },
  {
    label: "About",
    items: [
      { href: "/about", label: "About Us" },
      { href: "/gallery", label: "Gallery" },
    ],
  },
  { label: "Help & Contact", href: "/help" },
];

const isLinkActive = (pathname: string, href: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(href));

const isGroupActive = (pathname: string, group: NavGroup) =>
  group.href
    ? isLinkActive(pathname, group.href)
    : (group.items ?? []).some((item) => isLinkActive(pathname, item.href));

const PublicHeader = () => {
  const { logoSrc, systemNameAm, systemNameEn } = useBranding();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const logo = logoSrc || "/mintex/logo.png";

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsMobileMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileMenuOpen]);

  const lineAm = systemNameAm?.trim() || ORG_NAME_AM;
  const lineEn = systemNameEn?.trim() || ORG_NAME_EN;

  const NavbarLogo = () => (
    <Link href="/" className="relative z-20 mr-4 flex items-center space-x-2 px-2 py-1 text-sm font-normal text-black" onClick={() => setIsMobileMenuOpen(false)}>
      <img src="/logo-only.svg" alt="" width={50} height={50} />
      <div className="flex flex-col">
        <span className="text-golden-deep font-semibold text-md -mt-[2px]">
          Ministry of Mines
        </span>
        <span className="text-golden-deep font-semibold text-md">
          የማዕድን ሚኒስቴር
        </span>
      </div>
    </Link>
  );

  return (
    <nav data-public-nav className="fixed inset-x-0 top-0 z-[1000] mx-auto w-full lg:px-4 lg:py-3">
      {/* ================= DESKTOP ================= */}
      <div className="hidden lg:flex mx-auto w-full max-w-7xl items-center justify-between rounded-full bg-white px-4 py-2 shadow-[0_8px_24px_-6px_rgba(3,30,45,0.28)]">
        <NavbarLogo />

        <div className="ml-auto flex items-center gap-1">
          {NAV_GROUPS.map((group) => {
            const isActive = isGroupActive(pathname, group);
            const itemClass = `relative z-10 inline-flex items-center gap-1 rounded-full px-4 py-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
              isActive
                ? "text-golden-deep font-semibold bg-slate-100"
                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            }`;

            if (group.href) {
              return (
                <Link
                  key={group.label}
                  href={group.href}
                  className={itemClass}
                  aria-current={isActive ? "page" : undefined}
                >
                  {group.label}
                </Link>
              );
            }

            return (
              <DropdownMenu key={group.label} modal={false}>
                <DropdownMenuTrigger className={`${itemClass} data-[state=open]:bg-gray-100`}>
                  {group.label}
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={10} className="z-[1002] min-w-48 rounded-xl p-1.5">
                  {(group.items ?? []).map((item) => {
                    const itemActive = isLinkActive(pathname, item.href);
                    return (
                      <DropdownMenuItem key={item.href} asChild className="cursor-pointer rounded-lg px-3 py-2">
                        <Link
                          href={item.href}
                          aria-current={itemActive ? "page" : undefined}
                          className={itemActive ? "font-semibold text-golden-deep" : "text-gray-700"}
                        >
                          {item.label}
                        </Link>
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
        </div>
      </div>

      {/* ================= MOBILE ================= */}
      <div className="flex lg:hidden flex-col items-center justify-between bg-white w-full px-4 py-2 shadow-sm">
        <div className="flex w-full items-center justify-between">
          <NavbarLogo />
          <button
            type="button"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="public-mobile-menu"
            className="inline-flex size-11 items-center justify-center rounded-full text-black outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        id="public-mobile-menu"
        className={`fixed inset-0 z-[1001] transition-opacity duration-300 lg:hidden ${isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50"
          onClick={() => setIsMobileMenuOpen(false)}
        />

        {/* Drawer Content */}
        <div
          className={`fixed top-0 left-0 w-[100%] max-w-sm h-full bg-white px-6 py-5 shadow-xl transition-transform duration-300 transform flex flex-col gap-6 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <NavbarLogo />
            <button type="button" aria-label="Close menu" onClick={() => setIsMobileMenuOpen(false)} className="inline-flex size-11 items-center justify-center rounded-full text-black outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-col flex-1 overflow-y-auto gap-4">
            {NAV_GROUPS.map((group) => {
              const links = group.href ? [{ href: group.href, label: group.label }] : group.items ?? [];
              return (
                <div key={group.label}>
                  {!group.href && (
                    <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {group.label}
                    </div>
                  )}
                  {links.map((item) => {
                    const isActive = isLinkActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex w-full px-3 py-3 rounded-lg transition-colors text-lg font-medium mb-1 ${
                          isActive
                            ? "text-golden-deep font-semibold bg-amber-100"
                            : "text-gray-600 hover:text-golden-deep hover:bg-amber-50"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default PublicHeader;
