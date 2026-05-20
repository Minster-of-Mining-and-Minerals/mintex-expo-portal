"use client";

import { useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { useDispatch } from "react-redux";
import { getSocketUrl } from "@/utils/socketUrl";
import { notificationApi } from "@/redux/api/notificationApi";
import type { AppNotification } from "@/redux/types/notification";

let sharedSocket: Socket | null = null;

/**
 * Subscribes to real-time notifications for the logged-in user.
 */
export function useNotificationSocket(userId: string | undefined) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!userId || typeof window === "undefined") return;

    if (!sharedSocket) {
      sharedSocket = io(getSocketUrl(), {
        query: { userId },
        transports: ["websocket", "polling"],
      });
    } else if (sharedSocket.disconnected) {
      sharedSocket.connect();
    }

    const onNotification = (_payload: AppNotification) => {
      dispatch(
        notificationApi.util.invalidateTags([
          { type: "Notification", id: "LIST" },
          { type: "Notification", id: "UNREAD_COUNT" },
        ])
      );
    };

    sharedSocket.on("notification", onNotification);

    return () => {
      sharedSocket?.off("notification", onNotification);
    };
  }, [userId, dispatch]);
}
