/** Paths app users (role USER) may visit without a 403. */
const APP_USER_PUBLIC_PATHS = [
  /^\/$/,
  /^\/contact$/,
  /^\/about$/,
  /^\/kvizi$/,
  /^\/gamocdis-adgilebi\/?$/,
  /^\/theory(\/.*)?$/,
  /^\/sarchvevi$/,
  /^\/quizzes(\/.*)?$/,
  /^\/profile(\/.*)?$/,
  /^\/instructors(\/.*)?$/,
  /^\/messages(\/.*)?$/,
  /^\/asistenti(\/.*)?$/,
  /^\/ai(\/.*)?$/,
  /^\/login$/,
  /^\/forgot-password$/,
  /^\/reset-password$/,
  /^\/register(\/.*)?$/,
  /^\/verify-email$/,
  /^\/terms$/,
  /^\/privacy$/,
  /^\/refund$/,
  /^\/payment(\/.*)?$/,
  /^\/forbidden$/,
] as const;

/** Known instructor/admin app routes — visiting as USER yields 403. */
const INSTRUCTOR_ONLY_PATHS = [
  /^\/admin(\/.*)?$/,
  /^\/dashboard(\/.*)?$/,
  /^\/routes(\/.*)?$/,
  /^\/marshrutebi(\/.*)?$/,
  /^\/chemi-marshrutebi(\/.*)?$/,
  /^\/practice(\/.*)?$/,
  /^\/mistake-notes(\/.*)?$/,
  /^\/notes(\/.*)?$/,
  /^\/my-students(\/.*)?$/,
  /^\/my-practices(\/.*)?$/,
  /^\/pending(\/.*)?$/,
  /^\/packages\/?$/,
  /^\/checkout\/?$/,
  /^\/my-package\/?$/,
  /^\/my-invoices\/?$/,
  /^\/support\/?$/,
] as const;

export const FORBIDDEN_PATH = "/forbidden";

/** Logged-in instructor waiting for admin approval — may only open these routes. */
const PENDING_INSTRUCTOR_ALLOWED_PATHS = [
  /^\/$/,
  /^\/about\/?$/,
  /^\/terms\/?$/,
  /^\/privacy\/?$/,
  /^\/refund\/?$/,
  /^\/pending\/?$/,
  /^\/packages\/?$/,
  /^\/checkout\/?$/,
  /^\/my-package\/?$/,
  /^\/my-invoices\/?$/,
  /^\/support\/?$/,
  /^\/payment(\/.*)?$/,
  // Account only — full /profile requires ACTIVE (AccessGuard + package).
  /^\/profile\/settings\/?$/,
  /^\/profile\/change-password\/?$/,
  /^\/contact\/?$/,
  /^\/forbidden\/?$/,
  /^\/login\/?$/,
  /^\/logout\/?$/,
  /** თეორია — უფასო, რეგისტრაციის გარეშე */
  /^\/theory(\/.*)?$/,
  /^\/kvizi(\/.*)?$/,
  /^\/gamocdis-adgilebi\/?$/,
] as const;

/** ACTIVE instructor whose paid entitlement period ended — renew via packages. */
const EXPIRED_PACKAGE_INSTRUCTOR_ALLOWED_PATHS =
  PENDING_INSTRUCTOR_ALLOWED_PATHS;

/** Instructor route editor/list — uses site navbar, not dashboard sidebar. */
export function isInstructorRoutesAppPath(pathname: string): boolean {
  return pathname === "/routes" || pathname.startsWith("/routes/");
}

export function isPendingInstructorAllowedPath(pathname: string): boolean {
  return PENDING_INSTRUCTOR_ALLOWED_PATHS.some((pattern) =>
    pattern.test(pathname),
  );
}

export function isExpiredPackageInstructorAllowedPath(pathname: string): boolean {
  return EXPIRED_PACKAGE_INSTRUCTOR_ALLOWED_PATHS.some((pattern) =>
    pattern.test(pathname),
  );
}

export function isAppUserPublicPath(pathname: string): boolean {
  return APP_USER_PUBLIC_PATHS.some((pattern) => pattern.test(pathname));
}

export function isInstructorOnlyPath(pathname: string): boolean {
  if (pathname.startsWith("/admin/setup")) return false;
  return INSTRUCTOR_ONLY_PATHS.some((pattern) => pattern.test(pathname));
}

export function forbiddenPath(from?: string): string {
  if (!from) return FORBIDDEN_PATH;
  return `${FORBIDDEN_PATH}?from=${encodeURIComponent(from)}`;
}
