import { describe, expect, it } from "vitest";
import { mapErrorForAgent } from "../../src/gateway/errors/error-mapping.js";
import { GatewayError } from "../../src/gateway/errors/gateway-errors.js";

describe("mapErrorForAgent", () => {
  it("never includes stack in output", () => {
    const err = new GatewayError("TIMEOUT", "Timed out", { retryable: true });
    const mapped = mapErrorForAgent(err);
    expect(mapped.message).toBe("Timed out");
    expect(JSON.stringify(mapped)).not.toContain("stack");
  });

  it("masks unknown errors", () => {
    const mapped = mapErrorForAgent(new Error("secret internal detail"));
    expect(mapped.code).toBe("INTERNAL");
    expect(mapped.message).not.toContain("secret");
  });
});