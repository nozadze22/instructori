import { describe, expect, it } from "vitest";
import { attachDevAgentAuthFromQuery } from "../../src/http/request-context.js";
import type { WorkerEnv } from "../../src/env.js";

const env = {
  AI_GATEWAY_DEV_HEADER_AUTH: "true",
  ENVIRONMENT: "local",
} as unknown as WorkerEnv;

describe("attachDevAgentAuthFromQuery", () => {
  it("maps query params to trusted headers on agent paths", () => {
    const request = new Request(
      "https://ai.test/agents/instructori-chat-agent/s1?access_token=t&instructori_user_id=uid-1&instructori_role=USER",
    );
    const next = attachDevAgentAuthFromQuery(request, env);
    expect(next.headers.get("x-instructori-user-id")).toBe("uid-1");
    expect(next.headers.get("x-instructori-role")).toBe("USER");
  });

  it("no-ops outside agent paths", () => {
    const request = new Request(
      "https://ai.test/api/v1/health?instructori_user_id=uid-1&instructori_role=USER",
    );
    const next = attachDevAgentAuthFromQuery(request, env);
    expect(next.headers.get("x-instructori-user-id")).toBeNull();
  });
});