"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useGetMe } from "@/features/auth/login/hooks/login";
import { useNotificationSocket } from "@/features/notifications/hooks/use-notification-socket";

function NotificationSocketRunner() {
  useNotificationSocket();
  return null;
}

const IDLE_SOCKET_PATHS = new Set([
  "/login",
  "/register",
  "/verify-email",
  "/forbidden",
]);

export function NotificationSocketProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: me } = useGetMe();
  /** User id that finished the idle deferral; no sync reset — gating is derived below. */
  const [idleReadyUserId, setIdleReadyUserId] = useState<string | null>(null);

  const canConnect =
    me != null &&
    me.accessStatus !== "BLOCKED" &&
    !IDLE_SOCKET_PATHS.has(pathname);

  useEffect(() => {
    if (!canConnect) return;
    if (idleReadyUserId === me.userId) return;

    const userId = me.userId;
    const onReady = () => setIdleReadyUserId(userId);

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(onReady, { timeout: 4_000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(onReady, 2_000);
    return () => window.clearTimeout(t);
  }, [canConnect, me, idleReadyUserId, pathname]);

  const socketActive = canConnect && idleReadyUserId === me.userId;

  return (
    <>
      {socketActive ? <NotificationSocketRunner /> : null}
      {children}
    </>
  );
}