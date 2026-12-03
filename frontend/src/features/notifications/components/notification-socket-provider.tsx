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
  const [idleReady, setIdleReady] = useState(false);

  useEffect(() => {
    if (!me || me.accessStatus === "BLOCKED") {
      setIdleReady(false);
      return;
    }
    if (IDLE_SOCKET_PATHS.has(pathname)) return;

    const onReady = () => setIdleReady(true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(onReady, { timeout: 4_000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(onReady, 2_000);
    return () => window.clearTimeout(t);
  }, [me, pathname]);

  const socketActive =
    Boolean(me) &&
    me.accessStatus !== "BLOCKED" &&
    !IDLE_SOCKET_PATHS.has(pathname) &&
    idleReady;

  return (
    <>
      {socketActive ? <NotificationSocketRunner /> : null}
      {children}
    </>
  );
}
