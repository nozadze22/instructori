import { describe, expect, it } from "vitest";
import {
  appendRagToSystemPrompt,
  extractLatestUserText,
} from "../../src/runtime/cloudflare/rag-prompt.js";

describe("RAG prompt helpers", () => {
  it("extracts latest user message text", () => {
    const text = extractLatestUserText([
      { role: "user", parts: [{ type: "text", text: "hello" }] },
      { role: "assistant", parts: [{ type: "text", text: "hi" }] },
      { role: "user", parts: [{ type: "text", text: "exam info?" }] },
    ]);
    expect(text).toBe("exam info?");
  });

  it("instructs model when no retrieval context exists", () => {
    const prompt = appendRagToSystemPrompt("Base", "");
    expect(prompt).toContain("No knowledge base passages");
    expect(prompt).not.toContain("[source:");
  });
});