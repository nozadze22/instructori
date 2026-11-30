/** Mirrors backend route content locales in DB `i18n` JSON. */
export const ROUTE_CONTENT_LOCALES = ["ru", "tr"] as const;
export type RouteContentLocale = "ka" | (typeof ROUTE_CONTENT_LOCALES)[number];

export type RouteI18nBundle = Partial<
  Record<
    (typeof ROUTE_CONTENT_LOCALES)[number],
    { title?: string; description?: string }
  >
>;

export type RouteStepI18nBundle = Partial<
  Record<(typeof ROUTE_CONTENT_LOCALES)[number], { voiceText?: string }>
>;

export function resolveRouteTitle(
  route: { title: string; i18n?: unknown },
  locale: RouteContentLocale,
): string {
  if (locale === "ka") return route.title;
  const bundle = route.i18n as RouteI18nBundle | null | undefined;
  const title = bundle?.[locale as keyof RouteI18nBundle]?.title?.trim();
  if (title) return title;

  if (locale === "ru") {
    const potiStyle = route.title.match(/^მარშრუტი\s+(\d+)\s*$/u);
    if (potiStyle) return `Маршрут №${potiStyle[1]}`;
    const cityNum = route.title.match(/^(.+?)\s*#\s*(\d+)/u);
    if (cityNum) {
      const cityRu = formatRouteCityLabel(cityNum[1].trim(), "ru") ?? cityNum[1].trim();
      return `${cityRu} — маршрут №${cityNum[2]}`;
    }
  }

  return route.title;
}

export function resolveRouteDescription(
  route: { description: string | null; i18n?: unknown },
  locale: RouteContentLocale,
  options: {
    emptyLabel: string;
    /** Shown for routes without DB translation but with standard exam-route copy */
    genericOfficial?: string;
  },
): string {
  const stored = route.description?.trim() || "";
  if (locale === "ka") return stored || options.emptyLabel;

  const bundle = route.i18n as RouteI18nBundle | null | undefined;
  const localized = bundle?.[locale as keyof RouteI18nBundle]?.description?.trim();
  if (localized) return localized;

  if (stored && options.genericOfficial && /საგამოცდო|ოფიციალური|exam/i.test(stored)) {
    return options.genericOfficial;
  }

  return stored || options.emptyLabel;
}

const CITY_DISPLAY_RU: Record<string, string> = {
  ბათუმი: "Батуми",
  ფოთი: "Поти",
  თბილისი: "Тбилиси",
  ქუთაისი: "Кутаиси",
  რუსთავი: "Рустави",
  ოზურგეთი: "Озургети",
  საჩხერე: "Сачхере",
  თელავი: "Телави",
  გორი: "Гори",
  ზუგდიდი: "Зугдиди",
};

export function formatRouteCityLabel(
  city: string | null,
  appLocale: string,
): string | null {
  if (!city) return null;
  if (appLocale !== "ru") return city;
  return CITY_DISPLAY_RU[city] ?? city;
}

export function resolveStepVoiceText(
  step: { voiceText: string | null; i18n?: unknown },
  locale: RouteContentLocale,
): string | null {
  if (locale === "ka") return step.voiceText;
  const bundle = step.i18n as RouteStepI18nBundle | null | undefined;
  const localized = bundle?.[locale as keyof RouteStepI18nBundle]?.voiceText?.trim();
  if (localized) return localized;
  return step.voiceText;
}

export function isBatumiSourceKey(sourceKey?: string | null): boolean {
  return Boolean(sourceKey?.toLowerCase().startsWith("batumi-"));
}

/** Map site UI locale to route voice locale (tr when UI adds Turkish). */
export function routeVoiceLocaleFromAppLocale(appLocale: string): RouteContentLocale {
  if (appLocale === "ru") return "ru";
  if (appLocale === "tr") return "tr";
  return "ka";
}