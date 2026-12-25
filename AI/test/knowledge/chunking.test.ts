import { describe, expect, it } from "vitest";
import { chunkText, normalizeKnowledgeText } from "../../src/knowledge/utils/text.js";

describe("knowledge text chunking", () => {
  it("normalizes whitespace", () => {
    expect(normalizeKnowledgeText("a  \n\n\nb")).toBe("a\n\nb");
  });

  it("splits long text into overlapping chunks", () => {
    const text = "word ".repeat(400).trim();
    const chunks = chunkText(text, { maxChars: 200, overlap: 40 });
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]!.length).toBeLessThanOrEqual(200);
  });
});