export function shouldShowMobileBottomNav(pathname: string): boolean {
  const path = pathname.split("?")[0]?.split("#")[0] ?? pathname;

  if (path.startsWith("/admin") || path.startsWith("/dashboard")) {
    return false;
  }

  const hiddenPrefixes = [
    "/login",
    "/forgot-password",
    "/reset-password",
    "/register",
    "/verify-email",
    "/forbidden",
    "/asistenti",
  ] as const;

  return !hiddenPrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/** Main content padding when the mobile tab bar is visible. */
export const MOBILE_BOTTOM_NAV_MAIN_PB =
  "max-md:pb-[calc(4rem+env(safe-area-inset-bottom))]";

/** Chat FAB — tab bar visible, no PWA promo banner. */
export const MOBILE_CHAT_FAB_ABOVE_TAB_BAR =
  "max-sm:bottom-[calc(4rem+env(safe-area-inset-bottom))]";

/** Chat FAB — tab bar + PWA promo banner. */
export const MOBILE_CHAT_FAB_ABOVE_TAB_BAR_AND_PROMO =
  "max-sm:bottom-[calc(9.5rem+env(safe-area-inset-bottom))]";

export function mobileChatFabBottomClass(
  showTabBar: boolean,
  promoBannerVisible: boolean,
): string {
  if (!showTabBar) {
    return promoBannerVisible
      ? "max-sm:bottom-[calc(5.75rem+env(safe-area-inset-bottom))]"
      : "max-sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))]";
  }

  return promoBannerVisible
    ? MOBILE_CHAT_FAB_ABOVE_TAB_BAR_AND_PROMO
    : MOBILE_CHAT_FAB_ABOVE_TAB_BAR;
}