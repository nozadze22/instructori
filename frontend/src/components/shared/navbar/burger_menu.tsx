"use client";

import { AppLink } from "@/components/shared/app-link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import {
  ClipboardList,
  LayoutDashboard,
  LogIn,
  Map,
  Menu,
  UserPlus,
  UserRound,
} from "lucide-react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { PwaInstallButton } from "@/components/shared/pwa-install-button";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import type { AccessStatus } from "@/features/auth/login/api/login";
import {
  isNavbarLinkActive,
  mobileNavLinkClass,
  visibleNavbarLinks,
} from "./navbar_links";

type BurgerMenuProps = {
  appHref?: string | null;
  isAdmin?: boolean;
  isAppUser?: boolean;
  isInstructor?: boolean;
  accessStatus?: AccessStatus;
  isLoggedIn?: boolean;
};

type MobileNavLinkProps = {
  href: string;
  label: string;
  pathname: string;
  icon?: ReactNode;
  onNavigate: () => void;
};

function MobileNavLink({
  href,
  label,
  pathname,
  icon,
  onNavigate,
}: MobileNavLinkProps) {
  const active = isNavbarLinkActive(pathname, href);
  return (
    <AppLink
      href={href}
      onClick={onNavigate}
      className={mobileNavLinkClass(active)}
      aria-current={active ? "page" : undefined}
    >
      {icon}
      <span>{label}</span>
    </AppLink>
  );
}

export function BurgerMenu({
  appHref,
  isAdmin,
  isAppUser,
  isInstructor,
  accessStatus,
  isLoggedIn,
}: BurgerMenuProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [trackedPath, setTrackedPath] = useState(pathname);
  const tNav = useTranslations("nav");

  const navRole = isAppUser ? "USER" : isInstructor ? "INSTRUCTOR" : undefined;
  const pendingInstructor = isInstructor && accessStatus === "PENDING";

  if (pathname !== trackedPath) {
    setTrackedPath(pathname);
    if (open) setOpen(false);
  }

  const closeMenu = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={tNav("menuOpen")}
          />
        }
      >
        <Menu />
      </SheetTrigger>
      <SheetContent side="left" className="w-[85%] max-w-sm border-white/10 bg-card">
        <SheetHeader>
          <SheetTitle>{tNav("sheetTitle")}</SheetTitle>
        </SheetHeader>
        <Separator />
        <nav className="flex flex-col gap-2 p-4">
          <div className="px-3 pb-1">
            <LocaleSwitcher className="mb-2 w-full sm:hidden" />
            <PwaInstallButton className="w-full" variant="secondary" />
          </div>
          {visibleNavbarLinks(Boolean(isLoggedIn), navRole, accessStatus).map(
            (link) => {
              const Icon = link.icon;
              return (
                <MobileNavLink
                  key={link.href}
                  href={link.href}
                  label={tNav(link.labelKey)}
                  pathname={pathname}
                  onNavigate={closeMenu}
                  icon={Icon ? <Icon className="size-4" /> : null}
                />
              );
            },
          )}

          {isAppUser ? (
            <MobileNavLink
              href="/profile"
              label={tNav("profile")}
              pathname={pathname}
              onNavigate={closeMenu}
              icon={<UserRound className="size-4" />}
            />
          ) : null}

          {appHref ? (
            <>
              <MobileNavLink
                href={appHref}
                label={isAdmin ? tNav("admin") : tNav("dashboard")}
                pathname={pathname}
                onNavigate={closeMenu}
                icon={<LayoutDashboard className="size-4" />}
              />
              {isInstructor && !pendingInstructor ? (
                <>
                  <MobileNavLink
                    href="/routes"
                    label={tNav("myRoutes")}
                    pathname={pathname}
                    onNavigate={closeMenu}
                    icon={<Map className="size-4" />}
                  />
                  {!isAdmin ? (
                    <MobileNavLink
                      href="/mistake-notes"
                      label={tNav("mistakes")}
                      pathname={pathname}
                      onNavigate={closeMenu}
                      icon={<ClipboardList className="size-4" />}
                    />
                  ) : null}
                  <MobileNavLink
                    href="/profile"
                    label={tNav("profile")}
                    pathname={pathname}
                    onNavigate={closeMenu}
                    icon={<UserRound className="size-4" />}
                  />
                </>
              ) : null}
            </>
          ) : (
            <>
              <MobileNavLink
                href="/login"
                label={tNav("login")}
                pathname={pathname}
                onNavigate={closeMenu}
                icon={<LogIn className="size-4" />}
              />
              <MobileNavLink
                href="/register"
                label={tNav("register")}
                pathname={pathname}
                onNavigate={closeMenu}
                icon={<UserPlus className="size-4" />}
              />
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}