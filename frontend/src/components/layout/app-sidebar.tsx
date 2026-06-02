"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { ChevronRight } from "lucide-react";

import { NAVIGATION } from "@/navigation.config";
import { canAccessItem } from "@/lib/can-access";
import { PermissionKey } from "@/lib/permissions";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { buildStructureTree } from "@/utils/buildStructureTree";
import { NavStructures } from "./nav-structures";
import { useBranding } from "@/providers/BrandingProvider";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultHomePath } from "@/lib/routeAccess";
import { useGetProfileQuery } from "@/redux/api/userApi";
import { getOrgDisplayName, getHeroTagline } from "@/lib/organizationBranding";
import { isIssueNavChildVisible } from "@/features/issue-management/utils/issueListScope";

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

export function AppSidebar() {
  const { permissions: userPermissions } = usePermissions();
  const { permissions: authPerms, isLoaded: authPermsLoaded } = useAuth();
  const locale = useLocale();
  const { logoSrc, systemNameEn, systemNameAm, heroTaglineEn, heroTaglineAm } =
    useBranding();
  const sidebarLogo = logoSrc || "/logo-land.png";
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
      if (item.url === "/complaints") {
        return isIssueNavChildVisible(c.url, userPermissions, {
          departmentId: profile?.department_id,
        });
      }
      return true;
    }),
  }));


  const { data: structuresData } = useGetStructuresQuery(LIST_ALL_PARAMS);
  const structureTree = buildStructureTree(structuresData?.data ?? []);

  return (
    <Sidebar collapsible="icon" variant="floating">
      {/* ---------- HEADER ---------- */}
      <SidebarHeader className="py-10">
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href={homeHref} className="flex flex-col items-center">
              <img
                src={sidebarLogo}
                alt={`${getOrgDisplayName(locale)} logo`}
                width={100}
                height={100}
                className="mx-auto mb-1 rounded-xl p-2 h-[100px] w-[100px] object-contain"
              />
              <div className="grid flex-1 text-center gap-1 text-sm leading-tight group-data-[collapsible=icon]:opacity-0">
                <span className="truncate font-semibold text-golden-dark">
                  {sidebarTitle}
                </span>
                <span className="truncate text-golden-dark">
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
                const issuesNav = item.url === "/complaints";
                const isGovStructures = item.url === "/structures";
                const hasDynamicChildren = isGovStructures && structureTree.length > 0;

                if (hasConfigChildren || hasDynamicChildren) {
                  return (
                    <Collapsible
                      key={item.title}
                      asChild
                      defaultOpen={
                        issuesNav
                          ? pathname.startsWith("/complaints")
                          : pathname.startsWith(item.url)
                      }
                      className="group/collapsible"
                    >
                      <SidebarMenuItem className="group-data-[collapsible=icon]:w-fit">
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={pathname.startsWith(item.url)}
                            className="text-primary hover:bg-golden-metallic hover:data-[active=false]:bg-golden-metallic
                              hover:data-[active=true]:bg-golden-dark hover:data-[active=true]:text-primary-foreground
                              px-5 py-5 group-data-[collapsible=icon]:px-2
                              group-data-[collapsible=icon]:justify-center
                              data-[active=true]:bg-golden-dark data-[active=true]:text-primary-foreground"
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
                            <SidebarMenuSub className="pt-1">
                              {item.children?.map((child) => (
                                <SidebarMenuSubItem key={child.url}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={
                                      pathname === child.url ||
                                      pathname.startsWith(`${child.url}/`)
                                    }
                                    className="text-primary hover:bg-golden-metallic
                                      hover:data-[active=false]:bg-golden-metallic
                                      hover:data-[active=true]:bg-golden-metallic
                                      hover:data-[active=true]:text-primary-foreground
                                      group-data-[collapsible=icon]:justify-center
                                      data-[active=true]:bg-golden-metallic
                                      data-[active=true]:text-primary"
                                  >
                                    <Link href={child.url} className="flex items-center gap-4">
                                      <child.icon className="h-4 w-4 shrink-0" />
                                      <span className="whitespace-nowrap truncate">{child.title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          ) : (
                            <NavStructures structures={structureTree} basePath={item.url} />
                          )}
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
                      className="text-primary hover:bg-golden-metallic px-5 py-5
                        group-data-[collapsible=icon]:px-2
                        group-data-[collapsible=icon]:justify-center
                        data-[active=true]:bg-golden-dark
                        data-[active=true]:text-primary-foreground"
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
