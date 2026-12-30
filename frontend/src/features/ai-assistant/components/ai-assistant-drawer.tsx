"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AiAssistantClient } from "@/features/ai-assistant/components/ai-assistant-client";
import { useAiAssistantDrawer } from "@/features/ai-assistant/components/ai-assistant-drawer-context";
import { useChatDrawer } from "@/features/chat/components/chat-drawer-context";

function useIsLargeScreen() {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mql = window.matchMedia("(min-width: 1024px)");
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    () => window.innerWidth >= 1024,
    () => false,
  );
}

/** Assistant sheet: full screen on mobile/tablet, 60% width on desktop. */
export function AiAssistantDrawer() {
  const { open, setOpen, closeAssistant } = useAiAssistantDrawer();
  const { closeChat } = useChatDrawer();
  const isLarge = useIsLargeScreen();
  const router = useRouter();

  const openFullPage = () => {
    closeAssistant();
    router.push("/asistenti");
  };

  useEffect(() => {
    if (open) closeChat();
  }, [closeChat, open]);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) closeChat();
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        style={
          isLarge
            ? { width: "60vw", maxWidth: "60vw", minWidth: "60vw" }
            : { width: "100vw", maxWidth: "100vw", minWidth: "100vw" }
        }
        className="h-dvh gap-0 border-border/70 bg-surface p-0 text-foreground data-[side=right]:w-full data-[side=right]:sm:!max-w-none"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>AI ასისტენტი</SheetTitle>
          <SheetDescription>ინსტრუქტორების ასისტენტი</SheetDescription>
        </SheetHeader>
        <div className="flex h-full min-h-0 flex-col">
          {open ? (
            <AiAssistantClient
              variant="drawer"
              onClose={closeAssistant}
              onExpand={openFullPage}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
