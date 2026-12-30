const TITLE_MAX = 80;

export const ASSISTANT_UNTITLED_CONVERSATION = "ახალი საუბარი";

export function conversationTitleFromQuestion(
  question: string | undefined | null,
): string {
  const text = question?.replace(/\s+/g, " ").trim() ?? "";
  if (!text) return ASSISTANT_UNTITLED_CONVERSATION;
  return text.length > TITLE_MAX
    ? `${text.slice(0, TITLE_MAX).trimEnd()}…`
    : text;
}
