"use client";

import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/components/shared/pwa-install-provider";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { useAiAssistantDrawer } from "@/features/ai-assistant/components/ai-assistant-drawer-context";
import { useCanChat } from "@/features/chat/components/chat-entry-button";
import {
  mobileChatFabBottomClass,
  shouldShowMobileBottomNav,
} from "@/lib/mobile-bottom-nav";
import { cn } from "@/lib/utils";

export function useCanOpenAiAssistant() {
  const { data: me } = useGetMe();
  return (
    Boolean(me) &&
    me?.accessStatus === "ACTIVE" &&
    (me?.role === "USER" ||
      me?.role === "INSTRUCTOR" ||
      me?.role === "ADMIN")
  );
}

function isAssistantPath(pathname: string) {
  return (
    pathname === "/asistenti" ||
    pathname.startsWith("/asistenti/") ||
    pathname === "/ai" ||
    pathname.startsWith("/ai/")
  );
}

function isAuthMarketingPath(pathname: string) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/verify-email")
  );
}

/** Compact icon for navbar / header bars. */
export function AiNavButton({ className }: { className?: string }) {
  const pathname = usePathname();
  const canOpen = useCanOpenAiAssistant();
  const { openAssistant } = useAiAssistantDrawer();

  if (!canOpen) return null;
  if (isAssistantPath(pathname) || isAuthMarketingPath(pathname)) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={className}
      aria-label="AI ასისტენტი"
      onClick={openAssistant}
    >
      <Bot className="size-4" />
    </Button>
  );
}

/** Floating button — opens the AI assistant drawer (chat-style). */
export function AiAssistantFloatingButton() {
  const pathname = usePathname();
  const canOpen = useCanOpenAiAssistant();
  const canChat = useCanChat();
  const { openAssistant } = useAiAssistantDrawer();
  const { promoBannerVisible } = usePwaInstall();
  const showMobileTabBar = shouldShowMobileBottomNav(pathname);

  if (!canOpen) return null;
  if (isAssistantPath(pathname) || isAuthMarketingPath(pathname)) return null;

  return (
    <button
      type="button"
      aria-label="AI ასისტენტი"
      onClick={openAssistant}
      className={cn(
        "cursor-pointer",
        "fixed z-40 inline-flex size-14 items-center justify-center rounded-full",
        "bg-primary text-primary-foreground shadow-[0_16px_40px_-12px_color-mix(in_oklch,var(--primary)_70%,transparent)]",
        "transition-[transform,bottom] duration-300 hover:scale-105 active:scale-95",
        mobileChatFabBottomClass(showMobileTabBar, promoBannerVisible),
        "sm:bottom-6",
        canChat
          ? "max-sm:bottom-[calc(8.5rem+env(safe-area-inset-bottom))] max-sm:right-4 sm:right-[6.25rem]"
          : "right-4 sm:right-6",
      )}
    >
      <Bot className="size-7" strokeWidth={2} />
    </button>
  );
}