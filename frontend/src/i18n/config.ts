/** UI locales (ka = default). Add `tr` here when Turkish site copy is ready. */
export const locales = ["ka", "ru"] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = "ka";
/** next-intl global default — avoids ENVIRONMENT_FALLBACK in dev/SSR. */
export const defaultTimeZone = "Asia/Tbilisi";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isAppLocale(value: string | undefined | null): value is AppLocale {
  return Boolean(value && (locales as readonly string[]).includes(value));
}