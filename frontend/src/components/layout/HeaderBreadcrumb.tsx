"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Link, usePathname } from "@/i18n/navigation";
import { NAV_SECTIONS, type NavItem } from "@/navigation.config";
import { useBreadcrumbTitle } from "@/providers/BreadcrumbProvider";
import { ADMIN_BASE } from "@/lib/adminRoutes";

type Crumb = { title: string; href?: string };

/** Numeric ids and UUID-like ids are never shown to users. */
const isIdSegment = (segment: string) =>
  /^\d+$/.test(segment) || /^[0-9a-f-]{16,}$/i.test(segment);

const humanize = (segment: string) =>
  segment.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Longest sidebar entry whose url is the current path or a parent of it. */
type NavMatch = { section: string; group?: NavItem; item: NavItem };

function findNavMatch(pathname: string): NavMatch | null {
  const candidates: NavMatch[] = [];
  for (const section of NAV_SECTIONS) {
    for (const top of section.items) {
      if (!top.children?.length && !top.external) candidates.push({ section: section.label, item: top });
      for (const child of top.children ?? []) {
        candidates.push({ section: section.label, group: top, item: child });
      }
    }
  }

  let best: NavMatch | null = null;
  for (const candidate of candidates) {
    const { url } = candidate.item;
    const matches = pathname === url || pathname.startsWith(`${url}/`);
    // ">=" so a child wins over its group when both share the same url.
    if (matches && (!best || url.length >= best.item.url.length)) {
      best = candidate;
    }
  }
  return best;
}

/**
 * Breadcrumbs shown inside the navy header, built from the sidebar navigation.
 * Detail pages show the real name when the page sets it with
 * `useBreadcrumbTitleEffect` / `useBreadcrumbTitleById`; otherwise "Details" — never an id.
 * Phones show a single "‹ Parent" link.
 */
export function HeaderBreadcrumb() {
  const pathname = usePathname();
  const { dynamicBreadcrumb, dynamicTitles, pageNotFound } = useBreadcrumbTitle();

  // A "Page not found" screen (unknown address, or no permission): show only that,
  // so the trail doesn't name the page.
  if (pageNotFound) {
    return (
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <span className="truncate text-sm font-semibold text-white" aria-current="page">
          Page not found
        </span>
      </nav>
    );
  }

  const crumbs: Crumb[] = [];
  const match = findNavMatch(pathname);
  const baseUrl = match?.item.url ?? "";

  if (match) {
    // Section and group are shown as text (they are labels, not pages).
    crumbs.push({ title: match.section });
    if (match.group) crumbs.push({ title: match.group.title });
    crumbs.push({ title: match.item.title, href: match.item.url });
  }

  // Pages outside the menu: the /admin prefix itself is not shown as a crumb.
  const base = baseUrl || (pathname === ADMIN_BASE || pathname.startsWith(`${ADMIN_BASE}/`) ? ADMIN_BASE : "");
  const rest = pathname
    .slice(base.length)
    .split("/")
    .filter(Boolean);

  rest.forEach((segment, index) => {
    const isLast = index === rest.length - 1;
    let title: string;
    if (isIdSegment(segment)) {
      title =
        dynamicTitles[segment] ||
        (isLast ? dynamicBreadcrumb.title : null) ||
        "Details";
    } else {
      title = humanize(segment);
    }
    // Only the first segment of a page outside the menu is linked (e.g. "Events");
    // deeper intermediate segments may not be pages of their own.
    const href = !match && index === 0 && !isLast ? `${base}/${segment}` : undefined;
    crumbs.push({ title, href });
  });

  if (crumbs.length === 0) return null;

  const current = crumbs[crumbs.length - 1];
  const parent = [...crumbs.slice(0, -1)].reverse().find((c) => c.href);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      {/* Phone: one "‹ Parent" link, or the current page title */}
      <div className="flex min-w-0 items-center text-sm sm:hidden">
        {parent?.href ? (
          <Link
            href={parent.href}
            className="inline-flex min-w-0 items-center gap-1 rounded-md font-medium text-white outline-none hover:underline focus-visible:ring-2 focus-visible:ring-golden-bright"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{parent.title}</span>
          </Link>
        ) : (
          <span className="truncate font-semibold text-white" aria-current="page">
            {current.title}
          </span>
        )}
      </div>

      {/* Tablet / desktop: full trail */}
      <ol className="hidden min-w-0 items-center gap-1.5 text-sm text-white/75 sm:flex">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li
              key={`${crumb.title}-${index}`}
              className={isLast ? "flex min-w-0 items-center gap-1.5" : "flex shrink-0 items-center gap-1.5"}
            >
              {index > 0 && (
                <ChevronRight className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
              )}
              {isLast ? (
                <span
                  className="truncate font-semibold text-white"
                  aria-current="page"
                  title={crumb.title}
                >
                  {crumb.title}
                </span>
              ) : crumb.href ? (
                <Link
                  href={crumb.href}
                  className="max-w-[14rem] truncate rounded-sm text-white/75 outline-none hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-golden-bright"
                  title={crumb.title}
                >
                  {crumb.title}
                </Link>
              ) : (
                <span className="max-w-[14rem] truncate" title={crumb.title}>
                  {crumb.title}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
