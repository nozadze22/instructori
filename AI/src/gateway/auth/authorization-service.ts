import type { AuthUserDto } from "../contracts/auth.js";
import type { AuthenticatedPrincipal } from "./authentication-service.js";
import { GatewayError } from "../errors/gateway-errors.js";

export const PERMISSIONS = {
  AI_CHAT: "ai:chat",
  AI_TOOLS_READ: "ai:tools:read",
  INSTRUCTOR_READ: "instructor:read",
  PROFILE_READ: "profile:read",
  EXAM_READ: "exam:read",
  BOOKING_READ: "booking:read",
  BOOKING_WRITE: "booking:write",
  BOOKING_CANCEL: "booking:cancel",
  KNOWLEDGE_READ: "knowledge:read",
  KNOWLEDGE_WRITE: "knowledge:write",
  THEORY_READ: "theory:read",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export class AuthorizationService {
  derivePermissions(principal: AuthenticatedPrincipal): readonly Permission[] {
    if (principal.source === "dev-headers") {
      return this.permissionsForRole(principal.role, "ACTIVE");
    }

    const user = principal.user;
    return this.permissionsForRole(user.role, user.accessStatus);
  }

  assertPermission(
    granted: readonly string[],
    required: Permission,
    action: string,
  ): void {
    if (!granted.includes(required)) {
      throw new GatewayError(
        "FORBIDDEN",
        `Missing permission ${required} for ${action}`,
      );
    }
  }

  assertActiveUser(user: AuthUserDto, action: string): void {
    if (user.accessStatus === "BLOCKED") {
      throw new GatewayError("FORBIDDEN", `Account blocked — cannot ${action}`);
    }
    if (user.role !== "ADMIN" && user.accessStatus !== "ACTIVE") {
      throw new GatewayError(
        "FORBIDDEN",
        `Account is not active — cannot ${action}`,
      );
    }
  }

  /** user.profile must always target the authenticated subject */
  assertSelfUserId(authenticatedUserId: string, requestedUserId?: string): void {
    if (requestedUserId && requestedUserId !== authenticatedUserId) {
      throw new GatewayError(
        "FORBIDDEN",
        "Cannot access another user's profile",
      );
    }
  }

  private permissionsForRole(
    role: AuthUserDto["role"],
    accessStatus: AuthUserDto["accessStatus"],
  ): Permission[] {
    const base: Permission[] = [PERMISSIONS.AI_CHAT, PERMISSIONS.AI_TOOLS_READ];

    if (accessStatus === "BLOCKED") {
      return base;
    }

    base.push(
      PERMISSIONS.INSTRUCTOR_READ,
      PERMISSIONS.EXAM_READ,
      PERMISSIONS.KNOWLEDGE_READ,
      PERMISSIONS.THEORY_READ,
    );

    if (role === "ADMIN" || accessStatus === "ACTIVE") {
      base.push(
        PERMISSIONS.PROFILE_READ,
        PERMISSIONS.BOOKING_READ,
        PERMISSIONS.BOOKING_WRITE,
        PERMISSIONS.BOOKING_CANCEL,
      );
    }

    if (role === "ADMIN") {
      base.push(PERMISSIONS.KNOWLEDGE_WRITE);
    }

    return [...new Set(base)];
  }
}