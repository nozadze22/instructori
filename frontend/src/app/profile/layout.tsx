"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AuthGate } from "@/features/auth/components/auth-gate";

const PENDING_PROFILE_PATHS = ["/profile/settings", "/profile/change-password"];

export default function ProfileLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const loginRedirect = `/login?next=${encodeURIComponent(pathname)}`;
  const allowPending =
    pathname === "/profile" ||
    PENDING_PROFILE_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );

  return (
    <AuthGate
      accessStatuses={allowPending ? ["ACTIVE", "PENDING"] : ["ACTIVE"]}
      pendingRedirect="/packages"
      redirectTo="/login"
      loginRedirect={loginRedirect}
    >
      {children}
    </AuthGate>
  );
}