export function appendRagToSystemPrompt(
  baseSystem: string,
  ragContext: string,
): string {
  if (!ragContext.trim()) {
    return `${baseSystem}\n\nNo knowledge base passages were retrieved for this turn. Answer from tools or say in Georgian when information is missing.`;
  }
  return `${baseSystem}

---
${ragContext}
---
Prefer retrieved passages when they answer the question. Do not mention source codes or chunk ids to the user. If retrieval does not cover the question, say in Georgian that you do not have that information.`;
}

export function extractLatestUserText(
  messages: Array<{ role: string; parts?: Array<{ type?: string; text?: string }> }>,
): string | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg?.role !== "user") {
      continue;
    }
    const text = (msg.parts ?? [])
      .filter((p) => p.type === "text" && p.text)
      .map((p) => p.text!)
      .join("\n")
      .trim();
    if (text) {
      return text;
    }
  }
  return undefined;
}