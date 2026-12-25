const FENCED_BLOCK = /```[\s\S]*?```/g;
const JSON_OBJECT_LINE = /^\s*[{[][\s\S]*[}\]]\s*$/;

export function sanitizeAssistantText(raw: string): string {
  const withoutFences = raw.replace(FENCED_BLOCK, "");
  const lines = withoutFences.split("\n").filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return true;
    }
    if (JSON_OBJECT_LINE.test(trimmed)) {
      return false;
    }
    if (/^```/.test(trimmed) || /^[{}\[\],]$/.test(trimmed)) {
      return false;
    }
    if (/^"[^"]+"\s*:/.test(trimmed)) {
      return false;
    }
    return true;
  });

  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function messageText(message: {
  parts: Array<{ type: string; text?: string }>;
}): string {
  const raw = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("");
  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: { code?: string; message?: string };
      };
      if (parsed.error?.code === "UNAUTHORIZED") {
        return "სესია ვერ დადასტურდა. განაახლე გვერდი და თავიდან შეხვდი.";
      }
      if (parsed.error?.message) {
        return "ჩატის მოთხოვნა ვერ შესრულდა. სცადე ხელახლა.";
      }
    } catch {
      /* keep original text */
    }
  }
  return raw;
}
