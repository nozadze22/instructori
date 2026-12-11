import type { AuthUser } from "@/features/auth/login/api/login";
import {
  isExpiredPackageInstructor,
  PACKAGES_RENEWAL_PATH,
} from "@/lib/instructor-package-access";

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
}): string {
  if (user.role === "ADMIN") return "/admin";
  if (user.role === "USER") return "/profile";
  if (user.role === "INSTRUCTOR") {
    if (user.accessStatus === "PENDING") {
      return "/packages";
    }
    if (isExpiredPackageInstructor(user as AuthUser)) {
      return PACKAGES_RENEWAL_PATH;
    }
    return "/profile";
  }
  return "/marshrutebi";
}
