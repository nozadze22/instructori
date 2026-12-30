import { getTurnstileSiteKeyFromEnv } from "@/lib/turnstile-server";

export const runtime = "nodejs";

export async function GET() {
  const siteKey = getTurnstileSiteKeyFromEnv();
  return Response.json(
    { siteKey },
    {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}