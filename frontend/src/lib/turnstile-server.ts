import { INSTRUCTOREBI_TURNSTILE_SITE_KEY } from "@/lib/turnstile";

/** Worker / server runtime — not inlined into the client bundle. */
export function getTurnstileSiteKeyFromEnv(): string {
  return (
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    process.env.TURNSTILE_SITE_KEY?.trim() ||
    INSTRUCTOREBI_TURNSTILE_SITE_KEY
  );
}