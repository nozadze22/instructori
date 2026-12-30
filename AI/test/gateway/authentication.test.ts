import { describe, expect, it, vi } from "vitest";
import { AuthenticationService } from "../../src/gateway/auth/authentication-service.js";
import type { GatewayConfig } from "../../src/gateway/config.js";

const baseConfig: GatewayConfig = {
  instructoriApiBaseUrl: "http://api.test",
  licenseApiBaseUrl: "http://license.test",
  theoryApiBaseUrl: "http://theory.test",
  requestTimeoutMs: 5_000,
  maxRetries: 0,
  allowDevHeaderAuth: false,
};

describe("AuthenticationService", () => {
  it("verifies JWT via /auth/me", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        userId: "uid-1",
        email: "u@test.com",
        fullName: "User",
        role: "USER",
        accessStatus: "ACTIVE",
        accessSource: "PAYMENT",
      }),
    );
    const auth = new AuthenticationService(baseConfig, fetchImpl);
    const request = new Request("https://ai.test", {
      headers: { "x-instructori-access-token": "jwt-token" },
    });

    const principal = await auth.authenticate(request);
    expect(principal.source).toBe("jwt");
    if (principal.source === "jwt") {
      expect(principal.user.userId).toBe("uid-1");
    }
    expect(fetchImpl).toHaveBeenCalled();
    const calls = fetchImpl.mock.calls as unknown as [string, RequestInit][];
    expect(calls[0]?.[0]).toContain("/auth/me");
  });

  it("reads access_token query on agent websocket paths", () => {
    const auth = new AuthenticationService(baseConfig);
    const request = new Request(
      "https://ai.test/agents/InstructoriChatAgent/session-1?access_token=ws-token",
    );
    expect(auth.extractAccessToken(request)).toBe("ws-token");
  });

  it("reads access_token from Cookie header", () => {
    const auth = new AuthenticationService(baseConfig);
    const request = new Request("https://ai.test/api/v1/conversations", {
      headers: { cookie: "access_token=jwt-from-cookie; Path=/" },
    });
    expect(auth.extractAccessToken(request)).toBe("jwt-from-cookie");
  });

  it("ignores access_token query on non-agent paths", () => {
    const auth = new AuthenticationService(baseConfig);
    const request = new Request("https://ai.test/api/v1/health?access_token=x");
    expect(auth.extractAccessToken(request)).toBeUndefined();
  });

  it("prefers JWT over dev headers when both are present", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        userId: "uid-jwt",
        email: "u@test.com",
        fullName: "User",
        role: "USER",
        accessStatus: "ACTIVE",
        accessSource: "PAYMENT",
      }),
    );
    const auth = new AuthenticationService(
      { ...baseConfig, allowDevHeaderAuth: true },
      fetchImpl,
    );
    const principal = await auth.authenticate(
      new Request("https://ai.test", {
        headers: {
          "x-instructori-access-token": "jwt-token",
          "x-instructori-user-id": "uid-dev",
          "x-instructori-role": "USER",
        },
      }),
    );
    expect(principal.source).toBe("jwt");
  });

  it("trusts dev proxy headers when enabled", async () => {
    const auth = new AuthenticationService({
      ...baseConfig,
      allowDevHeaderAuth: true,
    });
    const principal = await auth.authenticate(
      new Request("https://ai.test", {
        headers: {
          "x-instructori-user-id": "uid-dev",
          "x-instructori-role": "USER",
        },
      }),
    );
    expect(principal.source).toBe("dev-headers");
    if (principal.source === "dev-headers") {
      expect(principal.userId).toBe("uid-dev");
    }
  });

  it("rejects missing token when dev header auth disabled", async () => {
    const auth = new AuthenticationService(baseConfig);
    await expect(
      auth.authenticate(new Request("https://ai.test")),
    ).rejects.toThrow(/Missing access token/);
  });
});