import { describe, expect, it } from "vitest";
import {
  authFromHandshakeUrl,
  requestFromChatOptions,
} from "../../src/runtime/cloudflare/chat-options.js";

describe("chat turn auth", () => {
  it("reads handshake query params", () => {
    expect(
      authFromHandshakeUrl(
        "https://ai.test/agents/instructori-chat-agent/s1?access_token=tok&instructori_user_id=u1&instructori_role=USER",
      ),
    ).toEqual({
      accessToken: "tok",
      userId: "u1",
      role: "USER",
    });
  });

  it("puts stored handshake auth on the chat-turn request", () => {
    const request = requestFromChatOptions(undefined, {
      accessToken: "tok",
      userId: "u1",
      role: "USER",
    });
    expect(request.headers.get("x-instructori-access-token")).toBe("tok");
    expect(request.headers.get("x-instructori-user-id")).toBe("u1");
    expect(request.headers.get("x-instructori-role")).toBe("USER");
  });

  it("reads auth from WebSocket chat body", () => {
    const request = requestFromChatOptions({
      body: {
        instructoriAccessToken: "body-tok",
        instructoriUserId: "u2",
        instructoriRole: "INSTRUCTOR",
      },
    });
    expect(request.headers.get("x-instructori-access-token")).toBe("body-tok");
    expect(request.headers.get("x-instructori-user-id")).toBe("u2");
    expect(request.headers.get("x-instructori-role")).toBe("INSTRUCTOR");
  });
});
