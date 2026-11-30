/**
 * Route content locales (ka = default columns title / voiceText).
 * Add new entries here when enabling another language.
 */
export const ROUTE_CONTENT_LOCALES = ['ru', 'tr'] as const;

export type RouteContentLocale = 'ka' | (typeof ROUTE_CONTENT_LOCALES)[number];

export type RouteI18nEntry = {
  title?: string;
  description?: string;
};

export type RouteStepI18nEntry = {
  voiceText?: string;
};

export type RouteI18nBundle = Partial<
  Record<(typeof ROUTE_CONTENT_LOCALES)[number], RouteI18nEntry>
>;

export type RouteStepI18nBundle = Partial<
  Record<(typeof ROUTE_CONTENT_LOCALES)[number], RouteStepI18nEntry>
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRouteI18n(raw: unknown): RouteI18nBundle {
  if (!isRecord(raw)) return {};
  const out: RouteI18nBundle = {};
  for (const locale of ROUTE_CONTENT_LOCALES) {
    const entry = raw[locale];
    if (!isRecord(entry)) continue;
    const title =
      typeof entry.title === 'string' ? entry.title.trim() : undefined;
    const description =
      typeof entry.description === 'string' ? entry.description.trim() : undefined;
    if (title || description) {
      out[locale] = { ...(title ? { title } : {}), ...(description ? { description } : {}) };
    }
  }
  return out;
}

export function parseRouteStepI18n(raw: unknown): RouteStepI18nBundle {
  if (!isRecord(raw)) return {};
  const out: RouteStepI18nBundle = {};
  for (const locale of ROUTE_CONTENT_LOCALES) {
    const entry = raw[locale];
    if (!isRecord(entry)) continue;
    const voiceText =
      typeof entry.voiceText === 'string' ? entry.voiceText.trim() : undefined;
    if (voiceText) {
      out[locale] = { voiceText };
    }
  }
  return out;
}

export function isRouteContentLocale(
  value: string | undefined | null,
): value is RouteContentLocale {
  if (!value) return false;
  if (value === 'ka') return true;
  return (ROUTE_CONTENT_LOCALES as readonly string[]).includes(value);
}

export function normalizeContentLocale(
  value: string | undefined | null,
): RouteContentLocale {
  if (isRouteContentLocale(value)) return value;
  return 'ka';
}

export function resolveRouteTitle(
  route: { title: string; i18n?: unknown },
  locale: RouteContentLocale,
): string {
  if (locale === 'ka') return route.title;
  const bundle = parseRouteI18n(route.i18n);
  const localized = bundle[locale]?.title?.trim();
  return localized || route.title;
}

export function resolveRouteDescription(
  route: { description: string | null; i18n?: unknown },
  locale: RouteContentLocale,
): string | null {
  if (locale === 'ka') return route.description;
  const bundle = parseRouteI18n(route.i18n);
  const localized = bundle[locale]?.description?.trim();
  return localized ?? route.description;
}

export function resolveStepVoiceText(
  step: { voiceText: string | null; i18n?: unknown },
  locale: RouteContentLocale,
): string | null {
  if (locale === 'ka') return step.voiceText;
  const bundle = parseRouteStepI18n(step.i18n);
  const localized = bundle[locale]?.voiceText?.trim();
  if (localized) return localized;
  return step.voiceText;
}

/** Routes that ship localized navigation content (pilot: Batumi only). */
export function routeSupportsContentLocales(sourceKey: string | null | undefined): boolean {
  if (!sourceKey) return false;
  return sourceKey.toLowerCase().startsWith('batumi-');
}