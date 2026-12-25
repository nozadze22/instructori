"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";

import { usePwaInstall } from "@/components/shared/pwa-install-provider";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { useCanChat } from "@/features/chat/components/chat-entry-button";
import {
  mobileChatFabBottomClass,
  shouldShowMobileBottomNav,
} from "@/lib/mobile-bottom-nav";
import { cn } from "@/lib/utils";

function useCanOpenAiAssistant() {
  const { data: me } = useGetMe();
  return (
    Boolean(me) &&
    me?.accessStatus === "ACTIVE" &&
    (me?.role === "USER" ||
      me?.role === "INSTRUCTOR" ||
      me?.role === "ADMIN")
  );
}

/** Floating button — opens the AI assistant page (`/asistenti`). */
export function AiAssistantFloatingButton() {
  const pathname = usePathname();
  const canOpen = useCanOpenAiAssistant();
  const canChat = useCanChat();
  const { promoBannerVisible } = usePwaInstall();
  const showMobileTabBar = shouldShowMobileBottomNav(pathname);

  if (!canOpen) return null;
  if (pathname === "/asistenti" || pathname.startsWith("/asistenti/")) {
    return null;
  }
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/verify-email")
  ) {
    return null;
  }

  return (
    <Link
      href="/asistenti"
      aria-label="AI ასისტენტი"
      className={cn(
        "fixed z-40 inline-flex size-14 items-center justify-center rounded-full",
        "bg-primary text-primary-foreground shadow-[0_16px_40px_-12px_color-mix(in_oklch,var(--primary)_70%,transparent)]",
        "transition-[transform,bottom] duration-300 hover:scale-105 active:scale-95",
        mobileChatFabBottomClass(showMobileTabBar, promoBannerVisible),
        "sm:bottom-6",
        canChat ? "right-[4.75rem] sm:right-[5.75rem]" : "right-4 sm:right-6",
      )}
    >
      <Bot className="size-7" strokeWidth={2} />
    </Link>
  );
}