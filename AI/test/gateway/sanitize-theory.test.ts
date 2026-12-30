import { describe, expect, it } from "vitest";
import {
  sanitizeTheoryLookup,
  sanitizeTheoryOverview,
} from "../../src/gateway/sanitize-theory.js";

describe("sanitize theory payloads", () => {
  it("drops internal ids and image urls from lookup matches", () => {
    const result = sanitizeTheoryLookup({
      licenseCategory: "B",
      answersHidden: false,
      matches: [
        {
          licenseCategory: "B",
          ticketNumber: 3,
          ticketTitle: "გზაჯვარედინი",
          questionNumber: 4,
          sourceId: "B-3-4",
          prompt: "ვის აქვს უპირატესობა?",
          hasImage: true,
          imageUrl: "https://cdn.example/q.png",
          id: "uuid",
          options: [{ letter: "A", text: "მარჯვნიდან მომავალს" }],
          correctLetter: "A",
          correctText: "მარჯვნიდან მომავალს",
          explanation: "მარჯვენა ხელი.",
        },
      ],
    });

    expect(result.matches[0]?.correctLetter).toBe("A");
    expect(JSON.stringify(result)).not.toContain("uuid");
    expect(JSON.stringify(result)).not.toContain("cdn.example");
  });

  it("clears matches when answers are hidden", () => {
    const result = sanitizeTheoryLookup({
      licenseCategory: "B",
      answersHidden: true,
      matches: [
        {
          ticketNumber: 1,
          ticketTitle: "A",
          questionNumber: 1,
          prompt: "hidden",
          correctLetter: "B",
        },
      ],
    });
    expect(result.matches).toEqual([]);
  });

  it("keeps overview free of question text", () => {
    const result = sanitizeTheoryOverview({
      licenseCategory: "B",
      answersHidden: false,
      totalQuestions: 10,
      ticketCount: 2,
      topics: [
        {
          ticketNumber: 1,
          title: "ნიშნები",
          questionCount: 5,
          prompt: "should-not-leak",
        },
      ],
    });
    expect(result.topics).toEqual([
      { ticketNumber: 1, title: "ნიშნები", questionCount: 5 },
    ]);
    expect(JSON.stringify(result)).not.toContain("should-not-leak");
  });
});
