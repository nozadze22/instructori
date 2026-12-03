"use client";

import type { ReactNode } from "react";

import { useChatSocket } from "@/features/chat/hooks/use-chat-socket";
import { useChatRealtimeActive } from "@/features/realtime/use-app-realtime-scope";

function ChatSocketRunner() {
  useChatSocket();
  return null;
}

export function ChatSocketProvider({ children }: { children: ReactNode }) {
  const chatActive = useChatRealtimeActive();
  return (
    <>
      {chatActive ? <ChatSocketRunner /> : null}
      {children}
    </>
  );
}
