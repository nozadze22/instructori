import { describe, expect, it } from "vitest";
import {
  AuthorizationService,
  PERMISSIONS,
} from "../../src/gateway/auth/authorization-service.js";

describe("AuthorizationService", () => {
  const authz = new AuthorizationService();

  it("grants booking permissions to active users", () => {
    const perms = authz.derivePermissions({
      source: "jwt",
      accessToken: "t",
      user: {
        userId: "u1",
        email: "a@b.co",
        fullName: "A",
        role: "USER",
        accessStatus: "ACTIVE",
        accessSource: "PAYMENT",
      },
    });
    expect(perms).toContain(PERMISSIONS.BOOKING_WRITE);
    expect(perms).toContain(PERMISSIONS.PROFILE_READ);
    expect(perms).toContain(PERMISSIONS.THEORY_READ);
  });

  it("blocks cross-user profile access", () => {
    expect(() =>
      authz.assertSelfUserId("user-a", "user-b"),
    ).toThrow(/another user/);
  });

  it("denies missing tool permission", () => {
    expect(() =>
      authz.assertPermission(["ai:chat"], PERMISSIONS.BOOKING_WRITE, "test"),
    ).toThrow(/FORBIDDEN|Missing permission/);
  });
});