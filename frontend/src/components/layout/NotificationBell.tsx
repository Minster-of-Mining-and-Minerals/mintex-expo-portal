"use client";

import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/usePermissions";
import { useNotificationSocket } from "@/hooks/use-notification-socket";
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/redux/api/notificationApi";
import type { AppNotification } from "@/redux/types/notification";

function notificationHref(
  n: AppNotification,
  options?: { useMineDetail?: boolean }
): string | null {
  if (n.related_entity_type === "issue" && n.related_entity_id) {
    return options?.useMineDetail
      ? `/complaints/mine/${n.related_entity_id}`
      : `/complaints/${n.related_entity_id}`;
  }
  return null;
}

export function NotificationBell() {
  const router = useRouter();
  const { user } = useAuth();
  const { canAny } = usePermissions();
  const canHandleIssue = canAny([
    "ISSUES:ESCALATE",
    "ISSUES:ASSIGN",
    "ISSUES:RESOLVE",
    "ISSUES:UPDATE",
  ]);
  useNotificationSocket(user?.user_id);

  const { data: countData } = useGetUnreadNotificationCountQuery(undefined, {
    skip: !user?.user_id,
    pollingInterval: 60_000,
  });
  const { data: listData, isFetching } = useGetNotificationsQuery(
    { limit: 15 },
    { skip: !user?.user_id }
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  const unreadCount = countData?.data?.count ?? 0;
  const notifications = listData?.data ?? [];

  const openNotification = async (n: AppNotification) => {
    if (!n.is_read) {
      await markRead(n.notification_id);
    }
    const href = notificationHref(n, {
      useMineDetail:
        !canHandleIssue && n.title !== "Complaint assigned to you",
    });
    if (href) router.push(href);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          <span className="sr-only">Notifications</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              disabled={markingAll}
              onClick={(e) => {
                e.preventDefault();
                markAllRead();
              }}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isFetching && notifications.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">Loading…</p>
        ) : notifications.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            No notifications yet.
          </p>
        ) : (
          notifications.map((n) => {
            const href = notificationHref(n);
            return (
              <DropdownMenuItem
                key={n.notification_id}
                className={`flex cursor-pointer flex-col items-start gap-0.5 py-2 ${
                  !n.is_read ? "bg-muted/50" : ""
                }`}
                onClick={() => openNotification(n)}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span className="text-sm font-medium leading-tight">
                    {n.title}
                  </span>
                  {href && (
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                </div>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {n.message}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(n.created_at), {
                    addSuffix: true,
                  })}
                </span>
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
