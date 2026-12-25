import { describe, expect, it } from "vitest";
import { z } from "zod";

const testRequestSchema = z.object({
  prompt: z.string().min(1).max(2000).optional(),
  model: z.string().min(1).optional(),
});

describe("AI test request schema", () => {
  it("accepts empty object", () => {
    expect(testRequestSchema.safeParse({}).success).toBe(true);
  });

  it("rejects oversized prompts", () => {
    const result = testRequestSchema.safeParse({ prompt: "x".repeat(2001) });
    expect(result.success).toBe(false);
  });
});