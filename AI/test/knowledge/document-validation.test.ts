import { describe, expect, it } from "vitest";
import { extractTextFromDocument } from "../../src/knowledge/ingestion/document-validation.js";

describe("document validation", () => {
  it("extracts FAQ JSON into Q/A text", () => {
    const raw = JSON.stringify({
      items: [{ question: "რა არის Instructori?", answer: "პლატფორმა ინსტრუქტორებისთვის." }],
    });
    const text = extractTextFromDocument("FAQ", raw);
    expect(text).toContain("Q:");
    expect(text).toContain("ინსტრუქტორებისთვის");
  });
});