/** Paths app users (role USER) may visit without a 403. */
const APP_USER_PUBLIC_PATHS = [
  /^\/$/,
  /^\/contact$/,
  /^\/about$/,
  /^\/sarchvevi$/,
  /^\/quizzes(\/.*)?$/,
  /^\/profile(\/.*)?$/,
  /^\/instructors(\/.*)?$/,
  /^\/messages(\/.*)?$/,
  /^\/login$/,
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
] as const;

export const FORBIDDEN_PATH = "/forbidden";

/** Logged-in instructor waiting for admin approval — may only open these routes. */
const PENDING_INSTRUCTOR_ALLOWED_PATHS = [
  /^\/pending\/?$/,
  /^\/packages\/?$/,
  /^\/checkout\/?$/,
  /^\/payment(\/.*)?$/,
  /^\/profile\/?$/,
  /^\/profile\/settings\/?$/,
  /^\/profile\/change-password\/?$/,
  /^\/contact\/?$/,
  /^\/forbidden\/?$/,
] as const;

export function isBankDemoPath(pathname: string): boolean {
  return /^\/bank-demo(\/.*)?$/.test(pathname);
}

/** Instructor route editor/list — uses site navbar, not dashboard sidebar. */
export function isInstructorRoutesAppPath(pathname: string): boolean {
  return pathname === "/routes" || pathname.startsWith("/routes/");
}

export function isPendingInstructorAllowedPath(
  pathname: string,
  options?: { bankDemoAccessEnabled?: boolean },
): boolean {
  if (isBankDemoPath(pathname)) {
    return options?.bankDemoAccessEnabled === true;
  }
  return PENDING_INSTRUCTOR_ALLOWED_PATHS.some((pattern) =>
    pattern.test(pathname),
  );
}

export function canAccessBankDemoFrontend(options: {
  role?: string;
  bankDemoAccessEnabled?: boolean;
}): boolean {
  return (
    options.role === "INSTRUCTOR" && options.bankDemoAccessEnabled === true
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
