"use client";

import { usePathname } from "next/navigation";

import { useGetMe } from "@/features/auth/login/hooks/login";
import { useChatDrawer } from "@/features/chat/components/chat-drawer-context";
import { isAppUser, isRegisteredInstructor } from "@/lib/auth-paths";

/** When live chat WebSocket + conversation list should run. */
export function useChatRealtimeActive() {
  const pathname = usePathname();
  const { open: chatOpen } = useChatDrawer();
  const { data: me } = useGetMe();

  if (!me || me.accessStatus !== "ACTIVE") return false;
  if (!(isAppUser(me) || isRegisteredInstructor(me) || me.role === "ADMIN")) {
    return false;
  }
  return chatOpen || pathname === "/messages" || pathname.startsWith("/messages/");
}