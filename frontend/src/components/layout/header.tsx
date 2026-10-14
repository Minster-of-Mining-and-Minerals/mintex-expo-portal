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
    <header className="flex z-30 sticky top-2 h-16 shrink-0 items-center gap-3 px-4 mx-2 mb-0 rounded-xl bg-[#0D1F3C] border border-white/10 shadow-lg shadow-black/30 relative">
      {/* subtle shimmer */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 10% 0%, hsl(45,100%,50%,0.15) 0, transparent 60%)",
        }}
      />

      {showSidebarTrigger && (
        <SidebarTrigger className="-ml-1 shrink-0 relative text-white/70 hover:text-golden-classic hover:bg-white/10" />
      )}
      <div className="min-w-0 flex-1 relative">
        <h1 className="text-sm sm:text-base font-semibold text-white/90 truncate tracking-wide">
          {displayName}
        </h1>
        {(contextLine || roleLine) && (
          <p className="text-xs text-white/50 truncate">
            {[contextLine, roleLine].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2 relative">
        <NotificationBell />
        <NavUser user={userData} />
      </div>
    </header>
  );
}