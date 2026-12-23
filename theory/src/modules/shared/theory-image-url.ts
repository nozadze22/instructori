const PRAVA_HASH_WEBP = /\/[a-f0-9]{32}\.webp$/i;
const PRAVA_SOURCE_ID = /-prava-(\d+)$/i;

/**
 * Prava SQLite `image_custom` ხშირად hash.webp-ს ინახავს, მაგრამ CDN-ზე არსებობს `{id}.webp`.
 */
export function normalizeTheoryImageUrl(
  imageUrl: string | null | undefined,
  sourceId?: string | null,
): string | null {
  const raw = imageUrl?.trim();
  if (!raw) return null;
  if (!PRAVA_HASH_WEBP.test(raw)) return raw;

  const match = sourceId?.match(PRAVA_SOURCE_ID);
  if (!match) return raw;

  return raw.replace(PRAVA_HASH_WEBP, `/${match[1]}.webp`);
}