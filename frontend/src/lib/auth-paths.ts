import type { AuthUser } from "@/features/auth/login/api/login";

export function isAdminUser(user: AuthUser): boolean {
  return user.role === "ADMIN";
}

/** Instructor = registered user (not admin). Uses marshrutebi + profile, not dashboard. */
export function isRegisteredInstructor(user: AuthUser): boolean {
  return user.role === "INSTRUCTOR";
}

/** Student / app user — no instructor routes or tools. */
export function isAppUser(user: AuthUser): boolean {
  return user.role === "USER";
}

export function canAccessInstructorFeatures(user: AuthUser): boolean {
  return user.role === "INSTRUCTOR" || user.role === "ADMIN";
}

export function canAccessInstructorDashboard(user: AuthUser): boolean {
  return isAdminUser(user);
}

export function isPendingInstructor(user: AuthUser): boolean {
  return user.role === "INSTRUCTOR" && user.accessStatus === "PENDING";
}

export function appHomeForUser(user: {
  role: string;
  accessStatus: string;
  bankDemoAccessEnabled?: boolean;
}): string {
  if (user.role === "ADMIN") return "/admin";
  if (user.role === "USER") return "/profile";
  if (user.role === "INSTRUCTOR") {
    if (user.accessStatus === "PENDING" || user.bankDemoAccessEnabled) {
      return "/packages";
    }
    return "/dashboard";
  }
  return "/marshrutebi";
}
