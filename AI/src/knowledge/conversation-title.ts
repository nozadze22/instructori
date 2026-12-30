const TITLE_MAX = 80;

export function conversationTitleFromQuestion(
  question: string | undefined | null,
): string | null {
  const text = question?.replace(/\s+/g, " ").trim() ?? "";
  if (!text) return null;
  return text.length > TITLE_MAX
    ? `${text.slice(0, TITLE_MAX).trimEnd()}…`
    : text;
}

export function extractFirstUserText(
  messages: Array<{
    role?: string;
    parts?: Array<{ type?: string; text?: string }>;
  }>,
): string | undefined {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const text = (message.parts ?? [])
      .filter((part) => part.type === "text" && part.text)
      .map((part) => part.text!)
      .join("\n")
      .trim();
    if (text) return text;
  }
  return undefined;
}
