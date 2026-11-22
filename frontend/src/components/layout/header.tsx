"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { NavUser } from "./nav-user";
import { useAuth } from "@/hooks/use-auth";
import { getFileUrl } from "@/utils/fileUrl";
import { NotificationBell } from "./NotificationBell";
import { HeaderBreadcrumb } from "./HeaderBreadcrumb";

interface HeaderProps {
  /** When false, sidebar is hidden (e.g. profile-only users with no permissions). */
  showSidebarTrigger?: boolean;
}

function buildUserContextLine(user: ReturnType<typeof useAuth>["user"]): string {
  const parts: string[] = [];
  if (user?.structure?.name) parts.push(user.structure.name);
  if (user?.department?.name) parts.push(user.department.name);
  if (parts.length) return parts.join(" · ");
  return user?.email?.trim() || "";
}

/**
 * Sticky navy header (same colour as the sidebar) with a 3px gold bottom line:
 * menu button and breadcrumb on the left, bell + user menu on the right.
 */
export function Header({ showSidebarTrigger = true }: HeaderProps) {
  const { user, roles } = useAuth();

  const displayName = user?.full_name?.trim() || "Guest";
  const contextLine = buildUserContextLine(user);
  const roleLine =
    roles.length > 0 ? roles.join(", ") : undefined;

  const userData = {
    name: displayName,
    email: user?.email || "",
    avatar: user?.profile_image ? getFileUrl(user.profile_image) : undefined,
    detail: [contextLine, roleLine].filter(Boolean).join(" · ") || undefined,
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b-[3px] border-golden-bright bg-sidebar px-3 text-white sm:h-16 sm:px-4">
      {showSidebarTrigger && (
        <SidebarTrigger
          aria-label="Toggle menu"
          className="-ml-1 shrink-0 text-white hover:bg-white/10 hover:text-white"
        />
      )}
      <HeaderBreadcrumb />
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <NotificationBell />
        <NavUser user={userData} />
      </div>
    </header>
  );
}
