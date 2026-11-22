"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { ChevronRight } from "lucide-react";

import { NAVIGATION } from "@/navigation.config";
import { canAccessItem } from "@/lib/can-access";
import { PermissionKey } from "@/lib/permissions";
import { usePermissions } from "@/hooks/usePermissions";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { useBranding } from "@/providers/BrandingProvider";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultHomePath } from "@/lib/routeAccess";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { getOrgDisplayName, getHeroTagline } from "@/lib/organizationBranding";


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
  const { data: profile } = useGetProfileQuery();

  const homeHref = authPermsLoaded ? getDefaultHomePath(authPerms) : "/profile";

  const visibleNav = NAVIGATION.filter((item) =>
    canAccessItem(item, userPermissions)
  ).map((item) => ({
    ...item,
    children: item.children?.filter((c) => {
      if (!canAccessItem(c, userPermissions)) return false;

      return true;
    }),
  }));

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

      {/* ---------- CONTENT ---------- */}
      <SidebarContent className="hide-scrollbar">
        <SidebarGroup className="px-3 group-data-[collapsible=icon]:px-0">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
              {visibleNav.map((item) => {
                const hasConfigChildren =
                  item.children && item.children.length > 0;
                if (hasConfigChildren) {
                  return (
                    <Collapsible
                      key={item.title}
                      asChild
                      defaultOpen={pathname.startsWith(item.url)}
                      className="group/collapsible"
                    >
                      <SidebarMenuItem className="group-data-[collapsible=icon]:w-fit">
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={pathname.startsWith(item.url)}
                            className={COLLAPSIBLE_TRIGGER_CLASSES}
                          >
                            <Link
                              href={item.url}
                              className="flex-1 flex items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
                            >
                              <item.icon className="group-data-[collapsible=icon]:size-5 shrink-0" />
                              <span className="text-sm whitespace-nowrap truncate group-data-[collapsible=icon]:hidden">
                                {item.title}
                              </span>
                            </Link>
                            <ChevronRight
                              className="ml-auto transition-transform duration-200
                              group-data-[state=open]/collapsible:rotate-90
                              group-data-[collapsible=icon]:hidden"
                            />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          {hasConfigChildren ? (
                            <SidebarMenuSub className="pt-1 border-sidebar-border">
                              {item.children?.map((child) => (
                                <SidebarMenuSubItem key={child.url}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={
                                      pathname === child.url ||
                                      pathname.startsWith(`${child.url}/`)
                                    }
                                    className={SUB_BUTTON_CLASSES}
                                  >
                                    <Link href={child.url} className="flex items-center gap-3">
                                      <child.icon className="h-4 w-4 shrink-0" />
                                      <span className="whitespace-nowrap truncate">{child.title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          ) : null}
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  );
                }

                return (
                  <SidebarMenuItem
                    key={item.url}
                    className="group-data-[collapsible=icon]:w-fit"
                  >
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.url}
                      tooltip={item.title}
                      className={MENU_BUTTON_CLASSES}
                    >
                      <Link
                        href={item.url}
                        className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
                      >
                        <item.icon className="group-data-[collapsible=icon]:size-5 shrink-0" />
                        <span className="text-sm whitespace-nowrap truncate group-data-[collapsible=icon]:hidden">
                          {item.title}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
