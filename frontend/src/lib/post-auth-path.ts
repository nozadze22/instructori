import { appHomeForUser } from "@/lib/auth-paths";
import type { AuthUser } from "@/features/auth/login/api/login";

export function defaultPathForUser(
  user: Pick<AuthUser, "role" | "accessStatus" | "bankDemoAccessEnabled">,
): string {
  return appHomeForUser(user);
}

export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value === "admin") return "/admin";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return null;
}

export {
  appHomeForUser,
  canAccessInstructorDashboard,
  canAccessInstructorFeatures,
  isAdminUser,
  isAppUser,
  isRegisteredInstructor,
} from "@/lib/auth-paths";
