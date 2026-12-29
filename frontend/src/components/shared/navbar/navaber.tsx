"use client";

import { useClientMounted } from "@/hooks/use-client-mounted";
import { AppLink } from "@/components/shared/app-link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { Loading } from "@/components/shared/loading";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  appHomeForUser,
  isAdminUser,
  isAppUser,
  isPendingInstructor,
} from "@/lib/auth-paths";
import { cn } from "@/lib/utils";
import { PwaInstallButton } from "@/components/shared/pwa-install-button";
import { AiNavButton } from "@/features/ai-assistant/components/ai-assistant-fab";
import { ChatNavButton } from "@/features/chat/components/chat-entry-button";
import { NotificationsBell } from "@/features/notifications/components/notifications-bell";
import { BurgerMenu } from "./burger_menu";
import { NavbarLoginPopover } from "./navbar-login-popover";
import { NavbarUserMenu } from "./navbar-user-menu";
import {
  desktopNavLinkClass,
  isNavbarLinkActive,
  visibleNavbarLinks,
} from "./navbar_links";

type NavbarProps = {
  className?: string;
};

export function Navbar({ className }: NavbarProps) {
  const pathname = usePathname();
  const mounted = useClientMounted();
  const { data: me, isLoading } = useGetMe({ enabled: mounted });
  const tNav = useTranslations("nav");

  const navUser = mounted ? me : undefined;
  const navLoading = !mounted || isLoading;

  const appHref = navUser && isAdminUser(navUser) ? "/admin" : null;
  const pendingInstructor = Boolean(navUser && isPendingInstructor(navUser));

  return (
    <header
      className={cn(
        "fixed top-0 left-0 z-50 h-16 w-full max-w-full overflow-x-clip border-b border-white/5 bg-surface/60 backdrop-blur-md",
        className,
      )}
    >
      <nav className="mx-auto flex h-full w-full max-w-full items-center gap-2 overflow-x-clip px-3 sm:gap-3 sm:px-4 md:max-w-container md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-3">
          <div className="shrink-0">
            <BurgerMenu
              appHref={appHref}
              isAdmin={navUser?.role === "ADMIN"}
              isAppUser={navUser?.role === "USER"}
              isInstructor={navUser?.role === "INSTRUCTOR"}
              accessStatus={navUser?.accessStatus}
              isLoggedIn={Boolean(navUser)}
            />
          </div>
          <AppLink
            href={
              navUser
                ? isAppUser(navUser)
                  ? "/"
                  : appHomeForUser(navUser)
                : "/"
            }
            className="block max-w-[42vw] truncate text-base font-semibold tracking-tight text-primary sm:max-w-none sm:text-xl"
          >
            {tNav("brand")}
          </AppLink>
        </div>

        <div className="hidden h-full shrink items-stretch gap-4 overflow-hidden lg:flex lg:gap-6">
          {visibleNavbarLinks(
            Boolean(navUser),
            navUser?.role,
            navUser?.accessStatus,
          ).map((link) => {
            const active = isNavbarLinkActive(pathname, link.href);
            return (
              <AppLink
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  desktopNavLinkClass(active),
                  "h-full shrink-0 items-center whitespace-nowrap",
                )}
              >
                {tNav(link.labelKey)}
              </AppLink>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
          <LocaleSwitcher className="hidden sm:flex" />
          {pendingInstructor ? null : <NotificationsBell />}
          {pendingInstructor ? null : <AiNavButton />}
          {pendingInstructor ? null : <ChatNavButton />}
          <PwaInstallButton
            className="sm:hidden"
            showLabel={false}
            size="icon-sm"
            variant="ghost"
          />
          <PwaInstallButton className="hidden sm:inline-flex" />
          {navLoading ? (
            <Loading size={28} aria-label="იტვირთება" />
          ) : navUser ? (
            <NavbarUserMenu user={navUser} />
          ) : (
            <NavbarLoginPopover />
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
