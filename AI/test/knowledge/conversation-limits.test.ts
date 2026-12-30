import { describe, expect, it } from "vitest";
import {
  ASSISTANT_MAX_USER_QUESTIONS,
  countUserQuestions,
} from "../../src/knowledge/conversation-limits.js";

describe("conversation limits", () => {
  it("caps a thread at 40 user questions", () => {
    expect(ASSISTANT_MAX_USER_QUESTIONS).toBe(40);
  });

  it("counts only user turns", () => {
    expect(
      countUserQuestions([
        { role: "user" },
        { role: "assistant" },
        { role: "user" },
      ]),
    ).toBe(2);
  });
});
