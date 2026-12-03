"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { ChevronRight } from "lucide-react";

import { NAV_SECTIONS, type NavItem } from "@/navigation.config";
import { canAccessItem } from "@/lib/can-access";
import { usePermissions } from "@/hooks/usePermissions";
import { useBranding } from "@/providers/BrandingProvider";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultHomePath } from "@/lib/routeAccess";
import { getOrgDisplayName, getHeroTagline } from "@/lib/organizationBranding";
import { useGetProfileQuery } from "@/redux/api/userApi";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const stripLocale = (pathname: string) => {
  const segments = pathname.split("/");
  if (segments.length > 1 && ["en", "am"].includes(segments[1])) {
    return "/" + segments.slice(2).join("/");
  }
  return pathname;
};

const matchesPath = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(`${url}/`);

/* Navy sidebar; the active item is gold text with a gold indicator on a lighter navy. */
const MENU_BUTTON_CLASSES =
  "h-10 px-3 rounded-md text-white transition-colors duration-150 " +
  "hover:bg-sidebar-accent hover:text-white " +
  "focus-visible:ring-2 focus-visible:ring-golden-bright " +
  "group-data-[collapsible=icon]:px-2 " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-sidebar-accent data-[active=true]:text-golden-bright data-[active=true]:font-semibold " +
  "data-[active=true]:shadow-[inset_3px_0_0_hsl(var(--golden-bright))]";

const SUB_BUTTON_CLASSES =
  "h-9 rounded-md text-white transition-colors duration-150 " +
  "hover:bg-sidebar-accent hover:text-white " +
  "focus-visible:ring-2 focus-visible:ring-golden-bright " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-sidebar-accent data-[active=true]:text-golden-bright data-[active=true]:font-semibold " +
  "data-[active=true]:shadow-[inset_3px_0_0_hsl(var(--golden-bright))]";

const COLLAPSIBLE_TRIGGER_CLASSES =
  "h-10 px-3 rounded-md text-white transition-colors duration-150 " +
  "hover:bg-sidebar-accent hover:text-white " +
  "focus-visible:ring-2 focus-visible:ring-golden-bright " +
  "group-data-[collapsible=icon]:px-2 " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-transparent data-[active=true]:text-white data-[active=true]:font-semibold";

/** Section label: the one place the design system allows small capitals. */
const SECTION_LABEL_CLASSES =
  "h-8 px-3 text-[11px] font-semibold uppercase tracking-wide text-white/60";

/** Clickable section label (toggles the section open / closed). */
const SECTION_TRIGGER_CLASSES =
  "flex w-full items-center justify-between gap-2 rounded-md transition-colors duration-150 " +
  "hover:bg-sidebar-accent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-golden-bright";

/**
 * Accordion: one section open at a time. Remembered in this browser together with
 * the page it was chosen on; navigating to another page opens that page's section.
 */
const SECTIONS_STORAGE_KEY = "mintex.sidebar.sections";

const SECTIONS_CHANGED_EVENT = "mintex:sidebar-sections";

function subscribeSectionToggles(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SECTIONS_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SECTIONS_CHANGED_EVENT, onChange);
  };
}

function readSectionTogglesRaw(): string {
  try {
    return window.localStorage.getItem(SECTIONS_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

type SectionChoice = { open?: string | null; path?: string };

/** Server render and hydration start with nothing saved, so markup matches. */
const readServerToggles = () => "{}";

type VisibleItem = NavItem & { visibleChildren?: NavItem[] };

export function AppSidebar() {
  const { permissions: userPermissions } = usePermissions();
  const { permissions: authPerms, isLoaded: authPermsLoaded } = useAuth();
  const locale = useLocale();
  const { logoSrc, systemNameEn, systemNameAm, heroTaglineEn, heroTaglineAm } =
    useBranding();
  const sidebarLogo = logoSrc || "/logo-mom.png";
  const sidebarTitle =
    (locale === "am" ? systemNameAm : systemNameEn)?.trim() ||
    getOrgDisplayName(locale);
  const sidebarSubtitle =
    (locale === "am" ? heroTaglineAm : heroTaglineEn)?.trim() ||
    getHeroTagline(locale);
  const pathname = stripLocale(usePathname());
  const { state: sidebarState, isMobile } = useSidebar();
  const iconOnly = sidebarState === "collapsed" && !isMobile;

  // Accordion: the section holding the current page is open; the user can open another
  // (closing the rest) or close it, and that choice holds while they stay on this page.
  const togglesRaw = useSyncExternalStore(subscribeSectionToggles, readSectionTogglesRaw, readServerToggles);
  const sectionChoice = useMemo<SectionChoice>(() => {
    try {
      return JSON.parse(togglesRaw) as SectionChoice;
    } catch {
      return {};
    }
  }, [togglesRaw]);
  const toggleSection = useCallback(
    (label: string, open: boolean) => {
      const next: SectionChoice = { open: open ? label : null, path: pathname };
      try {
        window.localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable: the choice just isn't remembered
      }
      window.dispatchEvent(new Event(SECTIONS_CHANGED_EVENT));
    },
    [pathname]
  );
  // Kept from before: loads the profile into the shared cache for other screens.
  useGetProfileQuery();

  const homeHref = authPermsLoaded ? getDefaultHomePath(authPerms) : "/profile";

  // Each item keeps its own permission rule; a group shows when any child is visible,
  // and a section shows when any of its items is visible.
  const sections = NAV_SECTIONS.map((section) => ({
    label: section.label,
    items: section.items
      .map<VisibleItem | null>((item) => {
        if (item.children?.length) {
          const visibleChildren = item.children.filter((c) => canAccessItem(c, userPermissions));
          return visibleChildren.length ? { ...item, visibleChildren } : null;
        }
        return canAccessItem(item, userPermissions) ? item : null;
      })
      .filter((item): item is VisibleItem => item !== null),
  })).filter((section) => section.items.length > 0);

  // The longest matching url is the active page (so "Home Page Hero" wins over "Branding").
  const activeUrl = sections
    .flatMap((s) => s.items.flatMap((i) => (i.visibleChildren ? i.visibleChildren : [i])))
    .map((i) => i.url)
    .filter((url) => matchesPath(pathname, url))
    .sort((a, b) => b.length - a.length)[0];

  // The section holding the current page, and which section is open (one at a time).
  const activeSectionLabel = sections.find((sec) =>
    sec.items.some((i) => (i.visibleChildren ?? [i]).some((c) => c.url === activeUrl))
  )?.label;
  const openSectionLabel =
    sectionChoice.path === pathname && sectionChoice.open !== undefined
      ? sectionChoice.open
      : activeSectionLabel;

  return (
    <Sidebar collapsible="icon">
      {/* ---------- HEADER ---------- */}
      <SidebarHeader className="py-5 border-b border-sidebar-border group-data-[collapsible=icon]:py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link
              href={homeHref}
              className="flex flex-col items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            >
              {/* Logo on a white circle */}
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white p-1.5 group-data-[collapsible=icon]:h-9 group-data-[collapsible=icon]:w-9 group-data-[collapsible=icon]:p-1">
                <img
                  src={sidebarLogo}
                  alt={`${getOrgDisplayName(locale)} logo`}
                  width={44}
                  height={44}
                  className="h-auto max-h-full w-auto max-w-full rounded-full object-contain"
                />
              </div>
              <div className="grid flex-1 gap-0.5 text-center text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold text-white">
                  {sidebarTitle}
                </span>
                <span className="truncate text-xs text-white/75">
                  {sidebarSubtitle}
                </span>
              </div>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------- CONTENT: labelled sections ---------- */}
      <SidebarContent className="hide-scrollbar gap-0 py-2">
        {sections.map((section) => {
          const sectionUrls = section.items.flatMap((i) => (i.visibleChildren ?? [i]).map((c) => c.url));
          const holdsActivePage = activeUrl ? sectionUrls.includes(activeUrl) : false;
          // A single plain link (Dashboard) needs no toggle.
          const canCollapse = sectionUrls.length > 1;
          const open = iconOnly || !canCollapse || openSectionLabel === section.label;

          return (
          <Collapsible
            key={section.label}
            open={open}
            onOpenChange={(o) => toggleSection(section.label, o)}
            asChild
          >
          <SidebarGroup className="px-3 py-1 group-data-[collapsible=icon]:px-0">
            {canCollapse ? (
              <SidebarGroupLabel asChild className={SECTION_LABEL_CLASSES}>
                <CollapsibleTrigger className={SECTION_TRIGGER_CLASSES}>
                  <span className="flex items-center gap-2">
                    {section.label}
                    {!open && holdsActivePage && (
                      <span className="h-1.5 w-1.5 rounded-full bg-golden-bright" aria-hidden="true" />
                    )}
                  </span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
                    aria-hidden="true"
                  />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
            ) : (
              <SidebarGroupLabel className={SECTION_LABEL_CLASSES}>{section.label}</SidebarGroupLabel>
            )}
            <CollapsibleContent>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
                {section.items.map((item) => {
                  if (item.visibleChildren) {
                    const groupActive = item.visibleChildren.some((c) => c.url === activeUrl);
                    return (
                      <Collapsible
                        // Re-mount when the active page enters the group, so it opens automatically
                        key={`${item.title}-${groupActive}`}
                        asChild
                        defaultOpen={groupActive}
                        className="group/collapsible"
                      >
                        <SidebarMenuItem className="group-data-[collapsible=icon]:w-fit">
                          <CollapsibleTrigger asChild>
                            <SidebarMenuButton
                              tooltip={item.title}
                              isActive={groupActive}
                              className={COLLAPSIBLE_TRIGGER_CLASSES}
                            >
                              <Link
                                href={item.visibleChildren[0].url}
                                className="flex flex-1 items-center gap-3 group-data-[collapsible=icon]:justify-center"
                              >
                                <item.icon className="shrink-0 group-data-[collapsible=icon]:size-5" />
                                <span className="truncate whitespace-nowrap text-sm group-data-[collapsible=icon]:hidden">
                                  {item.title}
                                </span>
                              </Link>
                              <ChevronRight
                                className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 group-data-[collapsible=icon]:hidden"
                                aria-hidden="true"
                              />
                            </SidebarMenuButton>
                          </CollapsibleTrigger>

                          <CollapsibleContent>
                            <SidebarMenuSub className="border-sidebar-border pt-1">
                              {item.visibleChildren.map((child) => (
                                <SidebarMenuSubItem key={child.url}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={child.url === activeUrl}
                                    className={SUB_BUTTON_CLASSES}
                                  >
                                    <Link
                                      href={child.url}
                                      aria-current={child.url === activeUrl ? "page" : undefined}
                                      className="flex items-center gap-3"
                                    >
                                      <child.icon className="h-4 w-4 shrink-0" />
                                      <span className="truncate whitespace-nowrap">{child.title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </SidebarMenuItem>
                      </Collapsible>
                    );
                  }

                  return (
                    <SidebarMenuItem key={item.url} className="group-data-[collapsible=icon]:w-fit">
                      <SidebarMenuButton
                        asChild
                        isActive={item.url === activeUrl}
                        tooltip={item.title}
                        className={MENU_BUTTON_CLASSES}
                      >
                        <Link
                          href={item.url}
                          aria-current={item.url === activeUrl ? "page" : undefined}
                          className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center"
                        >
                          <item.icon className="shrink-0 group-data-[collapsible=icon]:size-5" />
                          <span className="truncate whitespace-nowrap text-sm group-data-[collapsible=icon]:hidden">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
          </Collapsible>
          );
        })}
      </SidebarContent>
    </Sidebar>
  );
}
