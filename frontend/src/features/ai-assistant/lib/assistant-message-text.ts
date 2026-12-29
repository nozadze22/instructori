const FENCED_BLOCK = /```[\s\S]*?```/g;
const JSON_OBJECT_LINE = /^\s*[{[][\s\S]*[}\]]\s*$/;

function stripMarkdownLinks(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\{\{[^}]+\}\}/g, "");
}

function isPhotoOrAvatarNoiseLine(trimmed: string): boolean {
  if (/avatarUrl/i.test(trimmed)) {
    return true;
  }
  if (/პროფილის\s*ფოტო/i.test(trimmed)) {
    return true;
  }
  if (/გადახედვა/i.test(trimmed) && /\{\{|\]\(/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Cuts LLM repetition loops (same substring glued many times) before display.
 */
export function collapseRunawayRepetition(text: string): string {
  if (!text) {
    return text;
  }

  let out = text.replace(/(.{2,48}?)(\1){3,}/gu, "$1");

  out = out
    .split("\n")
    .map((line) => {
      let lineOut = line.replace(/(.{2,48}?)(\1){3,}/gu, "$1");
      if (lineOut.length > 1600) {
        lineOut = `${lineOut.slice(0, 1600).trimEnd()}…`;
      }
      return lineOut;
    })
    .join("\n");

  if (out.length > 8000) {
    out = `${out.slice(0, 8000).trimEnd()}…`;
  }

  return out;
}

/** Strip markdown / decorative chars the model often emits in plain-text replies. */
export function stripAssistantFormatting(text: string): string {
  return (
    stripMarkdownLinks(text)
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1")
      .replace(/\u2605\s*/g, "")
      .replace(/[✦✧⭐🌟]/g, "")
      .replace(/\s{2,}/g, " ")
      .trim()
  );
}

export function sanitizeAssistantText(
  raw: string,
  options?: { streaming?: boolean },
): string {
  const streaming = options?.streaming === true;
  const withoutFences = raw.replace(FENCED_BLOCK, "");
  const lines = withoutFences.split("\n").filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return true;
    }
    if (streaming) {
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
    if (isPhotoOrAvatarNoiseLine(trimmed)) {
      return false;
    }
    return true;
  });

  const joined = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();

  const formatted = joined
    .split("\n")
    .map((line) => {
      const m = line.match(/^(\s*(?:[•\-*]|\d+[.)])\s+)(.*)$/);
      if (m) {
        return `${m[1]}${stripAssistantFormatting(m[2] ?? "")}`;
      }
      return stripAssistantFormatting(line);
    })
    .join("\n");

  return collapseRunawayRepetition(formatted);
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
