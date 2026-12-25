export type AssistantInstructorCard = {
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

type ToolLikePart = {
  type: string;
  toolName?: string;
  state?: string;
  output?: unknown;
};

function toolId(part: ToolLikePart): string | null {
  if (part.type === "dynamic-tool" && part.toolName) {
    return part.toolName;
  }
  if (part.type.startsWith("tool-")) {
    return part.type.slice("tool-".length);
  }
  return null;
}

function asCard(value: unknown): AssistantInstructorCard | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !raw.id.trim()) {
    return null;
  }
  const rating =
    raw.rating && typeof raw.rating === "object"
      ? (raw.rating as { average?: unknown; count?: unknown })
      : null;
  return {
    id: raw.id,
    fullName:
      typeof raw.fullName === "string" && raw.fullName.trim()
        ? raw.fullName
        : "ინსტრუქტორი",
    avatarUrl: typeof raw.avatarUrl === "string" ? raw.avatarUrl : null,
    city: typeof raw.city === "string" ? raw.city : null,
    instructorCategories: Array.isArray(raw.instructorCategories)
      ? raw.instructorCategories.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
    bio: typeof raw.bio === "string" ? raw.bio : null,
    hourlyRate: typeof raw.hourlyRate === "number" ? raw.hourlyRate : null,
    studentCount: typeof raw.studentCount === "number" ? raw.studentCount : 0,
    rating:
      rating &&
      typeof rating.average === "number" &&
      typeof rating.count === "number"
        ? { average: rating.average, count: rating.count }
        : null,
  };
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return value;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return value;
  }
}

function unwrapGatewayData(output: unknown): unknown {
  const parsed = parseMaybeJson(output);
  if (!parsed || typeof parsed !== "object") {
    return parsed;
  }
  const record = parsed as { ok?: unknown; data?: unknown; value?: unknown };
  if (record.ok === true) {
    return parseMaybeJson(record.data);
  }
  if ("value" in record && record.value !== undefined) {
    return parseMaybeJson(record.value);
  }
  return parsed;
}

export function instructorCardsFromToolPart(
  part: ToolLikePart,
): AssistantInstructorCard[] {
  if (part.state && part.state !== "output-available") {
    return [];
  }
  const id = toolId(part);
  if (id !== "instructor.search" && id !== "instructor.get") {
    return [];
  }

  const data = unwrapGatewayData(part.output);
  if (id === "instructor.get") {
    const card = asCard(data);
    return card ? [card] : [];
  }

  if (!data || typeof data !== "object") {
    return [];
  }
  const items = (data as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return [];
  }
  return items
    .map(asCard)
    .filter((card): card is AssistantInstructorCard => card !== null);
}

export function isInstructorLookupPart(part: ToolLikePart): boolean {
  const id = toolId(part);
  return id === "instructor.search" || id === "instructor.get";
}

export function instructorLookupFailed(part: ToolLikePart): boolean {
  if (!isInstructorLookupPart(part) || part.state !== "output-available") {
    return false;
  }
  const output = part.output;
  return Boolean(
    output &&
      typeof output === "object" &&
      (output as { ok?: unknown }).ok === false,
  );
}
