import { describe, expect, it } from "vitest";
import {
  resolveTrustedContext,
  TRUSTED_CONTEXT_HEADERS,
} from "../../src/core/context/resolve-trusted-context.js";

describe("resolveTrustedContext", () => {
  it("reads trusted headers from the gateway", () => {
    const request = new Request("https://example.com", {
      headers: {
        [TRUSTED_CONTEXT_HEADERS.userId]: "user-42",
        [TRUSTED_CONTEXT_HEADERS.role]: "instructor",
        [TRUSTED_CONTEXT_HEADERS.permissions]: "ai:chat,ai:tools:read",
        [TRUSTED_CONTEXT_HEADERS.locale]: "ka-GE",
        [TRUSTED_CONTEXT_HEADERS.sessionId]: "sess-1",
      },
    });

    const ctx = resolveTrustedContext({
      request,
      agentId: "instructori-assistant",
    });

    expect(ctx.userId).toBe("user-42");
    expect(ctx.permissions).toContain("ai:tools:read");
    expect(ctx.agentId).toBe("instructori-assistant");
  });

  it("uses dev defaults when headers are missing", () => {
    const ctx = resolveTrustedContext({
      request: new Request("https://example.com"),
      agentId: "instructori-assistant",
    });
    expect(ctx.role).toBe("guest");
    expect(ctx.permissions).toContain("ai:chat");
  });
});