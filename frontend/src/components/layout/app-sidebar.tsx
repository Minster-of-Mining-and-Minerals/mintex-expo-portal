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

const MENU_BUTTON_CLASSES =
  "text-[#D1D5DB] hover:bg-[rgba(212,175,55,0.15)] hover:text-white px-5 py-5 rounded-lg transition-all " +
  "group-data-[collapsible=icon]:px-2 " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-gradient-to-r data-[active=true]:from-[#D4AF37] data-[active=true]:to-[#C5A028] " +
  "data-[active=true]:text-white data-[active=true]:font-bold data-[active=true]:shadow-lg " +
  "data-[active=true]:border data-[active=true]:border-[rgba(212,175,55,0.4)]";

const SUB_BUTTON_CLASSES =
  "text-[#9CA3AF] hover:bg-[rgba(212,175,55,0.15)] hover:text-white rounded-lg transition-all " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-[rgba(212,175,55,0.25)] " +
  "data-[active=true]:text-white data-[active=true]:font-bold " +
  "data-[active=true]:border data-[active=true]:border-[rgba(212,175,55,0.35)]";

const COLLAPSIBLE_TRIGGER_CLASSES =
  "text-[#D1D5DB] hover:bg-[rgba(212,175,55,0.15)] hover:text-white px-5 py-5 rounded-lg transition-all " +
  "group-data-[collapsible=icon]:px-2 " +
  "group-data-[collapsible=icon]:justify-center " +
  "data-[active=true]:bg-[rgba(212,175,55,0.2)] " +
  "data-[active=true]:text-white data-[active=true]:font-semibold";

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
    <Sidebar collapsible="icon" variant="floating">
      {/* ---------- HEADER ---------- */}
      <SidebarHeader className="py-8 border-b border-white/10">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href={homeHref} className="flex flex-col items-center gap-2">
              <div className="h-16 w-16 rounded-2xl bg-golden-classic/10 border border-golden-classic/30 flex items-center justify-center shadow-inner">
                <img
                  src={sidebarLogo}
                  alt={`${getOrgDisplayName(locale)} logo`}
                  width={52}
                  height={52}
                  className="rounded-lg h-auto max-h-12 w-auto object-contain"
                />
              </div>
              <div className="grid flex-1 text-center gap-0.5 text-sm leading-tight group-data-[collapsible=icon]:opacity-0">
                <span className="truncate font-bold text-golden-classic">
                  {sidebarTitle}
                </span>
                <span className="truncate text-xs text-white/50">
                  {sidebarSubtitle}
                </span>
              </div>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* ---------- CONTENT ---------- */}
      <SidebarContent>
        <SidebarGroup className="px-5 group-data-[collapsible=icon]:px-0">
          <SidebarGroupContent>
            <SidebarMenu className="gap-2 group-data-[collapsible=icon]:items-center">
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
                              className="flex-1 flex items-center gap-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
                            >
                              <item.icon className="group-data-[collapsible=icon]:size-5 shrink-0" />
                              <span className="text-base whitespace-nowrap truncate group-data-[collapsible=icon]:hidden">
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
                            <SidebarMenuSub className="pt-1 border-white/10">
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
                                    <Link href={child.url} className="flex items-center gap-4">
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
                        className="flex items-center gap-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:items-center"
                      >
                        <item.icon className="group-data-[collapsible=icon]:size-5 shrink-0" />
                        <span className="text-base whitespace-nowrap truncate group-data-[collapsible=icon]:hidden">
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
