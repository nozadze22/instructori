/** Cloudflare Turnstile widget "Instructorebi" — public site key (not a secret). */
export const INSTRUCTOREBI_TURNSTILE_SITE_KEY = "0x4AAAAAAAHJK8_RKW-OZUJ9e";

export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
  INSTRUCTOREBI_TURNSTILE_SITE_KEY;

const TURNSTILE_TEST_SITE_KEYS = new Set([
  "1x00000000000000000000AA",
  "2x00000000000000000000AB",
  "3x00000000000000000000FF",
]);

export function isTurnstileTestModeForKey(siteKey: string): boolean {
  return TURNSTILE_TEST_SITE_KEYS.has(siteKey);
}

export function isTurnstileEnabled(): boolean {
  return TURNSTILE_SITE_KEY.length > 0;
}

/** Cloudflare test sitekeys show a visible “testing only” banner in the widget. */
export function isTurnstileTestMode(): boolean {
  return isTurnstileTestModeForKey(TURNSTILE_SITE_KEY);
}
