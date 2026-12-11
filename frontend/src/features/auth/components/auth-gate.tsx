"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import type {
  AccessStatus,
  Role,
} from "@/features/auth/login/api/login";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { SessionReplacedError } from "@/lib/api";
import { isAuthSessionLost } from "@/lib/auth-session";
import { LoadingFallback } from "@/components/shared/loading";
import {
  FORBIDDEN_PATH,
  forbiddenPath,
  isExpiredPackageInstructorAllowedPath,
} from "@/lib/route-access";
import {
  isExpiredPackageInstructor,
  PACKAGES_RENEWAL_PATH,
} from "@/lib/instructor-package-access";

type AuthGateProps = {
  children: ReactNode;
  roles?: Role[];
  accessStatuses?: AccessStatus[];
  /** When roles match but access is PENDING, send here instead of `redirectTo`. */
  pendingRedirect?: string;
  redirectTo: string;
  loginRedirect?: string;
};

export function AuthGate({
  children,
  roles,
  accessStatuses,
  pendingRedirect,
  redirectTo,
  loginRedirect = "/login",
}: AuthGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me, isLoading, isError, error } = useGetMe();

  const roleAllowed = !!me && (!roles || roles.includes(me.role));
  const accessAllowed =
    !me ||
    !accessStatuses ||
    me.role === "ADMIN" ||
    accessStatuses.includes(me.accessStatus);
  const packageRenewalRequired =
    !!me &&
    isExpiredPackageInstructor(me) &&
    !isExpiredPackageInstructorAllowedPath(pathname);
  const allowed = roleAllowed && accessAllowed && !packageRenewalRequired;

  useEffect(() => {
    if (isLoading) return;
    if (
      me &&
      isExpiredPackageInstructor(me) &&
      !isExpiredPackageInstructorAllowedPath(pathname)
    ) {
      router.replace(PACKAGES_RENEWAL_PATH);
      return;
    }
    if (isAuthSessionLost(me, isLoading, isError, error)) {
      const replaced = error instanceof SessionReplacedError;
      router.replace(
        replaced
          ? `${loginRedirect}?reason=session_replaced`
          : loginRedirect,
      );
    } else if (!me) {
      return;
    } else if (!allowed) {
      if (
        pendingRedirect &&
        roleAllowed &&
        me.accessStatus === "PENDING"
      ) {
        router.replace(pendingRedirect);
        return;
      }
      router.replace(
        redirectTo === FORBIDDEN_PATH ? forbiddenPath(pathname) : redirectTo,
      );
    }
  }, [
    allowed,
    error,
    isError,
    isLoading,
    loginRedirect,
    me,
    pathname,
    pendingRedirect,
    redirectTo,
    roleAllowed,
    router,
  ]);

  if (isLoading || !allowed) {
    return <LoadingFallback />;
  }

  return <>{children}</>;
}
