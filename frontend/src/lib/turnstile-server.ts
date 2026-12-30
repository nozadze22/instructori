/** Worker / server runtime — not inlined into the client bundle. */
export function getTurnstileSiteKeyFromEnv(): string {
  return (
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    process.env.TURNSTILE_SITE_KEY?.trim() ||
    ""
  );
}