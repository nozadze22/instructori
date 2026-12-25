export type PublicInstructorCard = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  city: string | null;
  instructorCategories: string[];
  bio: string | null;
  hourlyRate: number | null;
  studentCount: number;
  rating: { average: number; count: number } | null;
};

function asString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function asRating(
  value: unknown,
): { average: number; count: number } | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const rating = value as { average?: unknown; count?: unknown };
  const average = asNumber(rating.average);
  const count = asNumber(rating.count);
  if (average === null || count === null) {
    return null;
  }
  return { average, count };
}

/** Public chat card fields only — never email, phone, or internal records. */
export function toPublicInstructorCard(
  raw: Record<string, unknown>,
): PublicInstructorCard {
  const bio = asString(raw.bio);
  return {
    id: asString(raw.id) ?? "",
    fullName: asString(raw.fullName) ?? "ინსტრუქტორი",
    avatarUrl: asString(raw.avatarUrl),
    city: asString(raw.city),
    instructorCategories: asStringArray(raw.instructorCategories),
    bio: bio && bio.length > 180 ? `${bio.slice(0, 177)}…` : bio,
    hourlyRate: asNumber(raw.hourlyRate),
    studentCount: asNumber(raw.studentCount) ?? 0,
    rating: asRating(raw.rating),
  };
}

export function sanitizeInstructorCatalog(input: {
  items: unknown[];
  total: number;
  limit: number;
}): { items: PublicInstructorCard[]; total: number; limit: number } {
  const items = input.items
    .filter((item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object",
    )
    .map(toPublicInstructorCard)
    .filter((item) => item.id.length > 0);

  return {
    items,
    total: input.total,
    limit: input.limit,
  };
}
