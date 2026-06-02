"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { NavUser } from "./nav-user";
import { useAuth } from "@/hooks/use-auth";
import { getFileUrl } from "@/utils/fileUrl";
import { NotificationBell } from "./NotificationBell";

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
  };

  return (
    <header className="flex z-30 sticky shadow-md top-2 border h-16 shrink-0 items-center gap-2 px-4 rounded-xl bg-sidebar text-sidebar-foreground m-2 mb-0">
      {showSidebarTrigger && <SidebarTrigger className="-ml-1 shrink-0" />}
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-semibold truncate">{displayName}</h1>
        {(contextLine || roleLine) && (
          <p className="text-xs text-muted-foreground truncate">
            {[contextLine, roleLine].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <NotificationBell />
        <NavUser user={userData} />
      </div>
    </header>
  );
}