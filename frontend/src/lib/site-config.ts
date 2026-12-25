/** Canonical production site (Cloudflare Worker + custom domain). */
export const PRODUCTION_APP_URL = "https://www.instructorebi.com";

/** Browser tab, PWA, and metadata brand (not legacy SimDrive). */
export const APP_BRAND_NAME = "ინსტრუქტორები";
export const APP_BRAND_NAME_LATIN = "Instructorebi";
/** Public support inbox (UI + contact page). */
export const APP_SUPPORT_EMAIL = "support@instructorebi.com";

/** Public contact block (about + contact pages). */
export const APP_CONTACT_EMAIL = "giorgin432@gmail.com";
export const APP_CONTACT_PHONE_E164 = "+995551584867";
export const APP_CONTACT_PHONE_DISPLAY = "+995 551 58 48 67";
export const APP_CONTACT_PHONE_TEL = `tel:${APP_CONTACT_PHONE_E164}`;
export const APP_CONTACT_ADDRESS = "ხაშური, საქართველო";
export const APP_CONTACT_ADDRESS_MAP_URL =
  "https://maps.google.com/?q=Hashuri+Georgia";

/** Legal pages (Terms, Refund) — set NEXT_PUBLIC_LEGAL_* on Vercel when ready. */
export const APP_LEGAL_LAST_UPDATED = "07.12.2026";
export const APP_LEGAL_BUSINESS_NAME =
  process.env.NEXT_PUBLIC_LEGAL_BUSINESS_NAME?.trim() ||
  "ინდივიდუალური მეწარმე გიორგი ნოზხაძე";
export const APP_LEGAL_BUSINESS_ID =
  process.env.NEXT_PUBLIC_LEGAL_BUSINESS_ID?.trim() || "57801063906";
export const APP_DEFAULT_TITLE = `${APP_BRAND_NAME} | მართვის გამოცდის მომზადება`;
export const APP_TITLE_TEMPLATE = `%s | ${APP_BRAND_NAME}`;

export const PRODUCTION_APP_ORIGINS = [
  "https://www.instructorebi.com",
  "https://instructorebi.com",
  "https://instructori.vercel.app",
] as const;

/** Fly-hosted API (unchanged when frontend moves to Vercel). */
export const PRODUCTION_BACKEND_URL = "https://simdrive-pro-api.fly.dev";

export const PRODUCTION_NOTIFICATION_URL =
  "https://simdrive-pro-notification.fly.dev";

export const PRODUCTION_CHAT_URL = "https://simdrive-pro-chat.fly.dev";

export const LOCAL_APP_URL = "http://localhost:3001";
/** 127.0.0.1 avoids Windows Node fetch resolving localhost to ::1 while Nest listens on IPv4. */
export const LOCAL_BACKEND_URL = "http://127.0.0.1:4001";
/** Use 127.0.0.1 in dev — Node fetch on Windows often hits ::1 while Nest binds IPv4 only. */
export const LOCAL_NOTIFICATION_URL = "http://127.0.0.1:4002";
export const LOCAL_CHAT_URL = "http://127.0.0.1:4003";
export const LOCAL_THEORY_URL = "http://127.0.0.1:4004";
export const LOCAL_LICENSE_URL = "http://127.0.0.1:4005";
export const LOCAL_AI_SERVICE_URL = "http://127.0.0.1:8787";

export const PRODUCTION_THEORY_URL = "https://simdrive-pro-theory.fly.dev";
export const PRODUCTION_LICENSE_URL = "https://simdrive-pro-license.fly.dev";

/** Comma-separated value for Fly `CORS_ORIGIN` on API + notification apps. */
export const PRODUCTION_CORS_ORIGIN = PRODUCTION_APP_ORIGINS.join(",");

/**
 * Canonical absolute site URL for metadata, sitemap, robots, OG links.
 * On Vercel production (custom domain), never use VERCEL_URL — it is the
 * deployment host (*.vercel.app), which breaks Search Console sitemaps.
 */
export function resolvePublicSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  if (process.env.NODE_ENV === "development") {
    return LOCAL_APP_URL;
  }

  if (process.env.VERCEL_ENV === "preview") {
    const vercel = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
    if (vercel) return `https://${vercel}`;
  }

  return PRODUCTION_APP_URL;
}
