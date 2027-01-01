"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { ChevronRight, ExternalLink } from "lucide-react";

import { NAV_SECTIONS, type NavItem } from "@/navigation.config";
import { canAccessItem } from "@/lib/can-access";
import { usePermissions } from "@/hooks/usePermissions";
import { useBranding } from "@/providers/BrandingProvider";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultHomePath } from "@/lib/routeAccess";
import { getOrgDisplayName, getHeroTagline } from "@/lib/organizationBranding";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { useGetContactMessagesQuery } from "@/redux/api/websiteApi";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const stripLocale = (pathname: string) => {
  const segments = pathname.split("/");
  if (segments.length > 1 && ["en", "am"].includes(segments[1])) {
    return "/" + segments.slice(2).join("/");
  }
  return pathname;
};

const matchesPath = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(`${url}/`);

/* Navy sidebar; the current page is a gold pill (same as the inspection system). */
const ACTIVE_PILL =
  "data-[active=true]:bg-golden-bright data-[active=true]:font-semibold data-[active=true]:text-[#052B40] " +
  "data-[active=true]:hover:bg-golden-bright data-[active=true]:hover:text-[#052B40]";

const ITEM_CLASSES =
  "h-10 gap-3 px-3 rounded-lg text-[0.9375rem] text-white/90 transition-colors duration-150 " +
  "hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-golden-bright " +
  "group-data-[collapsible=icon]:justify-center " +
  ACTIVE_PILL;

const SUB_ITEM_CLASSES =
  "h-9 px-3 rounded-lg text-sm text-white/85 transition-colors duration-150 [&>svg]:text-current " +
  "hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-golden-bright " +
  ACTIVE_PILL;

type VisibleItem = NavItem & { visibleChildren?: NavItem[] };

/** Small gold count (e.g. new contact messages). */
function CountBadge({ count, onPill = false }: { count: number; onPill?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      className={`ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
        onPill ? "bg-[#052B40] text-golden-bright" : "bg-golden-bright text-[#052B40]"
      }`}
    >
      {count > 99 ? "99+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}

export function AppSidebar() {
  const { permissions: userPermissions } = usePermissions();
  const { permissions: authPerms, isLoaded: authPermsLoaded } = useAuth();
  const locale = useLocale();
  const { systemNameEn, systemNameAm, heroTaglineEn, heroTaglineAm } = useBranding();
  const sidebarTitle =
    (locale === "am" ? systemNameAm : systemNameEn)?.trim() || getOrgDisplayName(locale);
  const sidebarSubtitle =
    (locale === "am" ? heroTaglineAm : heroTaglineEn)?.trim() || getHeroTagline(locale);
  const pathname = stripLocale(usePathname());
  const { state: sidebarState, isMobile } = useSidebar();
  const iconOnly = sidebarState === "collapsed" && !isMobile;

  // Kept from before: loads the profile into the shared cache for other screens.
  useGetProfileQuery();

  const homeHref = authPermsLoaded ? getDefaultHomePath(authPerms) : "/admin/profile";

  // New contact messages, for the count beside "Contact Messages" (only for people who can read them).
  const canReadMessages = canAccessItem(
    { title: "", url: "", icon: ChevronRight, anyPermissions: ["CONTACT_MESSAGES:READ"] },
    userPermissions
  );
  const { data: messages } = useGetContactMessagesQuery(
    { limit: 1 },
    { skip: !canReadMessages, pollingInterval: 120_000 }
  );
  const badgeCount = (item: NavItem) =>
    item.badge === "contactMessagesNew" ? messages?.counts?.NEW ?? 0 : 0;

  // Each page keeps its own permission rule; a group shows when any of its pages is visible,
  // and a part (Event, Website, System) shows when any of its items is visible.
  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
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

  // The longest matching url is the current page (so "Home Page Hero" wins over "Branding").
  const activeUrl = sections
    .flatMap((s) => s.items.flatMap((i) => i.visibleChildren ?? [i]))
    .filter((i) => !i.external)
    .map((i) => i.url)
    .filter((url) => matchesPath(pathname, url))
    .sort((a, b) => b.length - a.length)[0];

  const renderLink = (item: NavItem) => {
    const active = item.url === activeUrl;
    const count = badgeCount(item);
    return (
      <SidebarMenuItem key={item.url} className="group-data-[collapsible=icon]:w-fit">
        <SidebarMenuButton asChild isActive={active} tooltip={item.title} className={ITEM_CLASSES}>
          {item.external ? (
            <a href={`/${locale}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
              <item.icon className="size-[18px] shrink-0" />
              <span className="truncate whitespace-nowrap group-data-[collapsible=icon]:hidden">{item.title}</span>
              <ExternalLink className="ml-auto size-3.5 shrink-0 opacity-60 group-data-[collapsible=icon]:hidden" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <Link href={item.url} aria-current={active ? "page" : undefined} className="flex items-center gap-3">
              <item.icon className="size-[18px] shrink-0" />
              <span className="truncate whitespace-nowrap group-data-[collapsible=icon]:hidden">{item.title}</span>
              {!iconOnly && <CountBadge count={count} onPill={active} />}
            </Link>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  const renderGroup = (item: VisibleItem) => {
    const children = item.visibleChildren ?? [];
    const groupActive = children.some((c) => c.url === activeUrl);
    const groupCount = children.reduce((n, c) => n + badgeCount(c), 0);

    // Collapsed to icons: the group icon opens its pages in a small menu beside the bar.
    if (iconOnly) {
      return (
        <SidebarMenuItem key={item.title} className="w-fit">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                tooltip={item.title}
                isActive={groupActive}
                className={`${ITEM_CLASSES} relative justify-center`}
              >
                <item.icon className="size-[18px] shrink-0" />
                <span className="sr-only">{item.title}</span>
                {groupCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-golden-bright" aria-hidden="true" />
                )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="start" sideOffset={12} className="min-w-56 rounded-lg">
              <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
              {children.map((child) => {
                const on = child.url === activeUrl;
                return (
                  <DropdownMenuItem
                    key={child.url}
                    asChild
                    className={on ? "bg-golden-bright font-semibold text-[#052B40] focus:bg-golden-bright focus:text-[#052B40]" : ""}
                  >
                    <Link href={child.url} aria-current={on ? "page" : undefined}>
                      <child.icon className="mr-2 size-4 text-current" />
                      {child.title}
                      <CountBadge count={badgeCount(child)} onPill={on} />
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      );
    }

    return (
      <Collapsible
        // Re-mount when the current page enters the group, so it opens by itself
        key={`${item.title}-${groupActive}`}
        asChild
        defaultOpen={groupActive}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              className={`${ITEM_CLASSES} ${
                groupActive
                  ? "font-semibold text-white group-data-[state=closed]/collapsible:text-golden-bright"
                  : ""
              }`}
            >
              <item.icon className="size-[18px] shrink-0" />
              <span className="truncate whitespace-nowrap">{item.title}</span>
              <span className="ml-auto flex items-center gap-2">
                <span className="contents group-data-[state=open]/collapsible:hidden">
                  <CountBadge count={groupCount} />
                </span>
                <ChevronRight
                  className="size-4 shrink-0 opacity-70 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </span>
            </SidebarMenuButton>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <SidebarMenuSub className="mx-0 ml-[1.3rem] mt-0.5 mb-1 translate-x-0 gap-0.5 border-l border-white/30 py-0.5 pl-2.5 pr-0">
              {children.map((child) => {
                const on = child.url === activeUrl;
                return (
                  <SidebarMenuSubItem key={child.url}>
                    <SidebarMenuSubButton asChild isActive={on} className={SUB_ITEM_CLASSES}>
                      <Link href={child.url} aria-current={on ? "page" : undefined}>
                        <child.icon className="size-4" />
                        <span className="truncate whitespace-nowrap">{child.title}</span>
                        <CountBadge count={badgeCount(child)} onPill={on} />
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                );
              })}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  };

  return (
    <Sidebar collapsible="icon">
      {/* ---------- HEADER: logo and name in one row ---------- */}
      <SidebarHeader className="gap-0 border-b border-white/10 p-0">
        <Link
          href={homeHref}
          title={sidebarTitle}
          className="flex h-16 items-center gap-3 px-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-golden-bright group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <img
            src="/logo-only.svg"
            alt={`${getOrgDisplayName(locale)} logo`}
            width={40}
            height={40}
            className="size-10 shrink-0 group-data-[collapsible=icon]:size-8"
          />
          <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate text-[0.9375rem] font-bold text-white">{sidebarTitle}</span>
            <span className="truncate text-xs text-white/65">{sidebarSubtitle}</span>
          </span>
        </Link>
      </SidebarHeader>

      {/* ---------- MENU: Event / Website / System, groups open and close ---------- */}
      <SidebarContent className="hide-scrollbar gap-0 py-2">
        {sections.map((section) => (
          <SidebarGroup key={section.label} className="px-3 py-1 group-data-[collapsible=icon]:px-2">
            {!section.hideLabel &&
              (iconOnly ? (
                <div className="mx-auto my-2 h-px w-8 bg-white/15" aria-hidden="true" />
              ) : (
                <h2 className="mb-1 mt-3 flex items-center gap-2.5 px-3 text-xs font-extrabold uppercase tracking-[0.14em] text-golden-bright after:h-px after:flex-1 after:bg-golden-bright/35">
                  {section.label}
                </h2>
              ))}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
                {section.items.map((item) => (item.visibleChildren ? renderGroup(item) : renderLink(item)))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
