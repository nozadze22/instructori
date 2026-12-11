import type { AuthUser } from "@/features/auth/login/api/login";

export const PACKAGE_EXPIRED_QUERY = "package_expired";

export const PACKAGES_RENEWAL_PATH = `/packages?reason=${PACKAGE_EXPIRED_QUERY}`;

export function isExpiredPackageInstructor(
  user: Pick<AuthUser, "role" | "accessStatus" | "instructorPackageAccess">,
): boolean {
  return (
    user.role === "INSTRUCTOR" &&
    user.accessStatus === "ACTIVE" &&
    user.instructorPackageAccess === "EXPIRED"
  );
}
