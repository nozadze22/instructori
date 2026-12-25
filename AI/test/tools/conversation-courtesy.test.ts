import { describe, expect, it } from "vitest";
import { courtesyReply } from "../../src/tools/conversation-courtesy-tool.js";

describe("conversation.courtesy", () => {
  it("returns Georgian replies for greetings and farewells", () => {
    expect(courtesyReply("greet")).toContain("გამარჯობა");
    expect(courtesyReply("farewell")).toContain("ნახვამდის");
    expect(courtesyReply("thanks")).toContain("არაფრის");
    expect(courtesyReply("help")).toContain("ინსტრუქტორი");
  });
});
