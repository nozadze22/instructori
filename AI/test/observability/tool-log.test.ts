import { describe, expect, it } from "vitest";
import { previewForLog } from "../../src/observability/tool-log.js";

describe("previewForLog", () => {
  it("stringifies objects and truncates long payloads", () => {
    const long = { a: "x".repeat(900) };
    const preview = previewForLog(long);
    expect(preview.endsWith("…")).toBe(true);
    expect(preview.length).toBeLessThanOrEqual(801);
  });
});