"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useGetMe } from "@/features/auth/login/hooks/login";
import { useNotificationSocket } from "@/features/notifications/hooks/use-notification-socket";
import { useRequestIdleReady } from "@/hooks/use-request-idle-ready";

function NotificationSocketRunner() {
  useNotificationSocket();
  return null;
}

const IDLE_SOCKET_PATHS = new Set([
  "/login",
  "/forgot-password",
  "/reset-password",
  "/register",
  "/verify-email",
  "/forbidden",
]);

export function NotificationSocketProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: me } = useGetMe();

  const canConnect =
    me != null &&
    me.accessStatus !== "BLOCKED" &&
    !IDLE_SOCKET_PATHS.has(pathname);

  const idleReady = useRequestIdleReady(canConnect, me?.userId);
  const socketActive = idleReady;

  return (
    <>
      {socketActive ? <NotificationSocketRunner /> : null}
      {children}
    </>
  );
}