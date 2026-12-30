"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { BatumiLocaleGuard } from "@/components/shared/locale-switcher";
import Navbar from "@/components/shared/navbar/navaber";
import Wrapper from "@/components/shared/wrapper/wrapper";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { MobileBottomNav } from "@/components/shared/mobile-bottom-nav";
import { ChatFloatingButton } from "@/features/chat/components/chat-entry-button";
import { AiAssistantFloatingButton } from "@/features/ai-assistant/components/ai-assistant-fab";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  MOBILE_BOTTOM_NAV_MAIN_PB,
  shouldShowMobileBottomNav,
} from "@/lib/mobile-bottom-nav";
import { isAppUser, isPendingInstructor } from "@/lib/auth-paths";
import { canTrustMeForRouteGuards } from "@/lib/auth-session";
import {
  forbiddenPath,
  isAppUserPublicPath,
  isExpiredPackageInstructorAllowedPath,
  isInstructorOnlyPath,
  isPendingInstructorAllowedPath,
} from "@/lib/route-access";
import {
  isExpiredPackageInstructor,
  PACKAGES_RENEWAL_PATH,
} from "@/lib/instructor-package-access";
import { cn } from "@/lib/utils";

function isAdminPanelPath(pathname: string) {
  if (!pathname.startsWith("/admin")) return false;
  if (pathname.startsWith("/admin/setup")) return false;
  return true;
}

function isInstructorAppPath(pathname: string) {
  return pathname.startsWith("/dashboard");
}

/** Always edge-to-edge (no Wrapper at any breakpoint). */
function isAlwaysFullBleedPath(pathname: string) {
  return (
    pathname === "/" ||
    pathname === "/contact" ||
    pathname === "/about" ||
    pathname === "/terms" ||
    pathname === "/privacy" ||
    pathname === "/refund" ||
    pathname === "/kvizi" ||
    pathname === "/gamocdis-adgilebi" ||
    pathname === "/theory" ||
    pathname.startsWith("/theory/") ||
    pathname === "/sarchvevi" ||
    pathname === "/quizzes" ||
    pathname.startsWith("/quizzes/") ||
    pathname === "/login" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname === "/verify-email" ||
    pathname === "/forbidden" ||
    pathname === "/profile" ||
    pathname.startsWith("/profile/") ||
    pathname === "/marshrutebi" ||
    pathname.startsWith("/marshrutebi/") ||
    pathname === "/routes" ||
    pathname.startsWith("/routes/") ||
    pathname === "/messages" ||
    pathname.startsWith("/messages/") ||
    pathname === "/asistenti" ||
    pathname.startsWith("/asistenti/")
  );
}

/** Full bleed on phones only — desktop uses Wrapper. */
function isMobileFullBleedPath(pathname: string) {
  return (
    pathname === "/practice" ||
    pathname.startsWith("/practice/") ||
    pathname === "/mistake-notes" ||
    pathname.startsWith("/mistake-notes/") ||
    pathname === "/notes" ||
    pathname.startsWith("/notes/")
  );
}

/** Footer — საჯარო გვერდები; ავტორიზაცია/ჩატი/პროფილი უფრო აპლიკაციურია. */
function shouldShowSiteFooter(pathname: string) {
  if (pathname.startsWith("/admin")) return false;
  if (pathname.startsWith("/dashboard")) return false;
  if (pathname === "/messages" || pathname.startsWith("/messages/")) return false;
  if (pathname === "/asistenti" || pathname.startsWith("/asistenti/")) return false;
  if (pathname === "/profile" || pathname.startsWith("/profile/")) return false;
  if (
    pathname === "/login" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname === "/verify-email" ||
    pathname === "/forbidden"
  ) {
    return false;
  }
  return true;
}

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isMobile = useIsMobile();
  const {
    data: me,
    isLoading: isMeLoading,
    isFetching: isMeFetching,
    isError: isMeError,
  } = useGetMe();

  useEffect(() => {
    if (!canTrustMeForRouteGuards(me, isMeLoading, isMeFetching, isMeError)) {
      return;
    }
    if (!me) return;

    if (
      isPendingInstructor(me) &&
      !isPendingInstructorAllowedPath(pathname)
    ) {
      router.replace(forbiddenPath(pathname));
      return;
    }
    if (
      isExpiredPackageInstructor(me) &&
      !isExpiredPackageInstructorAllowedPath(pathname)
    ) {
      router.replace(PACKAGES_RENEWAL_PATH);
      return;
    }
    if (!isAppUser(me)) return;
    if (isAppUserPublicPath(pathname)) return;
    if (isInstructorOnlyPath(pathname)) {
      router.replace(forbiddenPath(pathname));
    }
  }, [isMeError, isMeFetching, isMeLoading, me, pathname, router]);

  const pendingInstructor = Boolean(me && isPendingInstructor(me));

  const skipWrapper =
    isAlwaysFullBleedPath(pathname) ||
    (isMobile && isMobileFullBleedPath(pathname));

  if (isAdminPanelPath(pathname) || isInstructorAppPath(pathname)) {
    return (
      <>
        <BatumiLocaleGuard />
        {children}
      </>
    );
  }

  const showFooter = shouldShowSiteFooter(pathname);
  const showMobileBottomNav = shouldShowMobileBottomNav(pathname);
  const mainClassName = cn(
    "mt-16 flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-x-clip",
    showMobileBottomNav && MOBILE_BOTTOM_NAV_MAIN_PB,
  );

  if (skipWrapper) {
    return (
      <>
        <BatumiLocaleGuard />
        <Navbar />
        <main className={mainClassName}>{children}</main>
        {showFooter ? <SiteFooter /> : null}
        <MobileBottomNav />
        {pendingInstructor ? null : (
          <>
            <AiAssistantFloatingButton />
            <ChatFloatingButton />
          </>
        )}
      </>
    );
  }

  return (
    <>
      <BatumiLocaleGuard />
      <Navbar />
      <main className={mainClassName}>
        <Wrapper className="flex min-w-0 flex-1 flex-col">{children}</Wrapper>
      </main>
      {showFooter ? <SiteFooter /> : null}
      <MobileBottomNav />
      {pendingInstructor ? null : (
        <>
          <AiAssistantFloatingButton />
          <ChatFloatingButton />
        </>
      )}
    </>
  );
}
