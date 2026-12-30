export type TheoryOverviewResult = {
  licenseCategory: string;
  answersHidden: boolean;
  totalQuestions: number;
  ticketCount: number;
  topics: Array<{
    ticketNumber: number;
    title: string;
    questionCount: number;
  }>;
};

export type TheoryLookupMatch = {
  licenseCategory: string;
  ticketNumber: number;
  ticketTitle: string;
  questionNumber: number;
  sourceId: string | null;
  prompt: string;
  hasImage: boolean;
  options: Array<{ letter: string; text: string }>;
  correctLetter?: string;
  correctText?: string;
  explanation?: string | null;
};

export type TheoryLookupResult = {
  licenseCategory: string;
  answersHidden: boolean;
  matches: TheoryLookupMatch[];
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

export function sanitizeTheoryOverview(raw: unknown): TheoryOverviewResult {
  const row = asRecord(raw) ?? {};
  const topicsRaw = Array.isArray(row.topics) ? row.topics : [];
  return {
    licenseCategory: asString(row.licenseCategory) ?? "B",
    answersHidden: asBoolean(row.answersHidden),
    totalQuestions: asNumber(row.totalQuestions) ?? 0,
    ticketCount: asNumber(row.ticketCount) ?? 0,
    topics: topicsRaw
      .map((item) => {
        const topic = asRecord(item);
        if (!topic) return null;
        const ticketNumber = asNumber(topic.ticketNumber);
        const title = asString(topic.title);
        const questionCount = asNumber(topic.questionCount);
        if (ticketNumber == null || !title || questionCount == null) {
          return null;
        }
        return { ticketNumber, title, questionCount };
      })
      .filter((item): item is TheoryOverviewResult["topics"][number] => item != null),
  };
}

export function sanitizeTheoryLookup(raw: unknown): TheoryLookupResult {
  const row = asRecord(raw) ?? {};
  const answersHidden = asBoolean(row.answersHidden);
  const matchesRaw = Array.isArray(row.matches) ? row.matches : [];

  return {
    licenseCategory: asString(row.licenseCategory) ?? "B",
    answersHidden,
    matches: answersHidden
      ? []
      : matchesRaw
          .map((item) => sanitizeMatch(item))
          .filter((item): item is TheoryLookupMatch => item != null)
          .slice(0, 3),
  };
}

function sanitizeMatch(raw: unknown): TheoryLookupMatch | null {
  const row = asRecord(raw);
  if (!row) return null;
  const ticketNumber = asNumber(row.ticketNumber);
  const ticketTitle = asString(row.ticketTitle);
  const questionNumber = asNumber(row.questionNumber);
  const prompt = asString(row.prompt);
  if (
    ticketNumber == null ||
    !ticketTitle ||
    questionNumber == null ||
    !prompt
  ) {
    return null;
  }

  const options = (Array.isArray(row.options) ? row.options : [])
    .map((item) => {
      const option = asRecord(item);
      const letter = asString(option?.letter);
      const text = asString(option?.text);
      if (!letter || !text) return null;
      return { letter, text };
    })
    .filter((item): item is { letter: string; text: string } => item != null);

  const match: TheoryLookupMatch = {
    licenseCategory: asString(row.licenseCategory) ?? "B",
    ticketNumber,
    ticketTitle,
    questionNumber,
    sourceId: asString(row.sourceId) ?? null,
    prompt,
    hasImage: asBoolean(row.hasImage),
    options,
  };

  const correctLetter = asString(row.correctLetter);
  const correctText = asString(row.correctText);
  if (correctLetter) match.correctLetter = correctLetter;
  if (correctText) match.correctText = correctText;
  if (row.explanation === null || typeof row.explanation === "string") {
    match.explanation = row.explanation;
  }
  return match;
}
