import { describe, expect, it } from "vitest";
import { TrustedContextResolver } from "../../src/gateway/context/trusted-context-resolver.js";
import { AuthorizationService } from "../../src/gateway/auth/authorization-service.js";

describe("tenant / identity isolation", () => {
  it("uses JWT subject even if headers claim another userId", () => {
    const resolver = new TrustedContextResolver(new AuthorizationService());
    const request = new Request("https://ai.test", {
      headers: {
        "x-instructori-user-id": "attacker-id",
        "x-instructori-role": "ADMIN",
      },
    });

    const { execution } = resolver.resolve({
      request,
      agentId: "instructori-assistant",
      principal: {
        source: "jwt",
        accessToken: "tok",
        user: {
          userId: "victim-id",
          email: "v@v.com",
          fullName: "Victim",
          role: "USER",
          accessStatus: "PENDING",
          accessSource: null,
        },
      },
    });

    expect(execution.userId).toBe("victim-id");
    expect(execution.role).toBe("USER");
    expect(execution.permissions).not.toContain("booking:cancel");
  });
});