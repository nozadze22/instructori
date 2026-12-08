import type { AuthUser } from "@/features/auth/login/api/login";

/** Where to send an instructor after login, verify, or registration. */
export function instructorPostAuthPath(user: AuthUser): string {
  if (user.role !== "INSTRUCTOR") {
    return user.role === "ADMIN" ? "/admin" : "/profile";
  }

  if (user.accessStatus === "PENDING" || user.bankDemoAccessEnabled) {
    return "/packages";
  }

  return "/dashboard";
}