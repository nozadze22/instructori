"use client";

import dynamic from "next/dynamic";

import { AssistantChatLoadingShell } from "@/features/ai-assistant/components/assistant-chat-loading-shell";

const AiAssistantPage = dynamic(
  () =>
    import("@/features/ai-assistant/components/ai-assistant-page").then(
      (mod) => mod.AiAssistantPage,
    ),
  {
    ssr: false,
    loading: () => (
      <AssistantChatLoadingShell
        fill
        message="გვერდი იტვირთება…"
        submessage="ასისტენტის ინტერფეისი"
      />
    ),
  },
);

export function AiAssistantClient({
  variant = "page",
  onClose,
  onExpand,
}: {
  variant?: "page" | "drawer";
  onClose?: () => void;
  onExpand?: () => void;
}) {
  return (
    <div
      className={
        variant === "drawer"
          ? "flex h-full min-h-0 flex-1 flex-col"
          : "flex min-h-0 flex-1 flex-col"
      }
    >
      <AiAssistantPage
        variant={variant}
        onClose={onClose}
        onExpand={onExpand}
      />
    </div>
  );
}
