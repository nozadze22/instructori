"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AuthGate } from "@/features/auth/components/auth-gate";
import { FORBIDDEN_PATH } from "@/lib/route-access";

/** PENDING may only manage account — not the full instructor profile. */
const PENDING_PROFILE_PATHS = ["/profile/settings", "/profile/change-password"];

export default function ProfileLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const loginRedirect = `/login?next=${encodeURIComponent(pathname)}`;
  const allowPending = PENDING_PROFILE_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  return (
    <AuthGate
      accessStatuses={allowPending ? ["ACTIVE", "PENDING"] : ["ACTIVE"]}
      redirectTo={FORBIDDEN_PATH}
      loginRedirect={loginRedirect}
    >
      {children}
    </AuthGate>
  );
}