"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  BookOpenCheck,
  ClipboardList,
  Home,
  Map,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AppLink } from "@/components/shared/app-link";
import { isNavbarLinkActive } from "@/components/shared/navbar/navbar_links";
import { useClientMounted } from "@/hooks/use-client-mounted";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { shouldShowMobileBottomNav } from "@/lib/mobile-bottom-nav";
import { cn } from "@/lib/utils";

type TabDef = {
  href: string;
  labelKey: "home" | "routes" | "theory" | "theoryExams" | "kvizi" | "profile" | "login";
  icon: LucideIcon;
};

function tabsForSession(loggedIn: boolean): TabDef[] {
  if (loggedIn) {
    return [
      { href: "/theory", labelKey: "theory", icon: BookOpenCheck },
      { href: "/marshrutebi", labelKey: "routes", icon: Map },
      { href: "/kvizi", labelKey: "kvizi", icon: ClipboardList },
      { href: "/profile", labelKey: "profile", icon: UserRound },
    ];
  }

  return [
    { href: "/", labelKey: "home", icon: Home },
    { href: "/marshrutebi", labelKey: "routes", icon: Map },
    { href: "/theory", labelKey: "theoryExams", icon: BookOpenCheck },
    { href: "/login", labelKey: "login", icon: UserRound },
  ];
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const mounted = useClientMounted();
  const { data: me } = useGetMe({ enabled: mounted });
  const t = useTranslations("nav");

  if (!shouldShowMobileBottomNav(pathname)) {
    return null;
  }

  const loggedIn = Boolean(me);
  const tabs = tabsForSession(loggedIn);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-surface/92 backdrop-blur-xl md:hidden"
      aria-label={t("sheetTitle")}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const href =
            item.href === "/login"
              ? `/login?redirect=${encodeURIComponent(pathname)}`
              : item.href;
          const active =
            item.href === "/login"
              ? pathname === "/login"
              : isNavbarLinkActive(pathname, item.href);

          return (
            <AppLink
              key={`${item.href}-${item.labelKey}`}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 pt-1 text-[10px] font-medium leading-tight transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground active:text-primary",
              )}
            >
              <Icon
                className={cn("size-5 shrink-0", active && "stroke-[2.25]")}
                aria-hidden
              />
              <span className="max-w-full truncate">{t(item.labelKey)}</span>
            </AppLink>
          );
        })}
      </div>
    </nav>
  );
}