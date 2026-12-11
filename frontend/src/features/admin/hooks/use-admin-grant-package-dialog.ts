"use client";

import { useEffect, useMemo } from "react";
import { useQueryState } from "nuqs";

import type { AdminUser } from "@/features/admin/api/users";
import { searchParams } from "@/lib/search-params";

export function useAdminGrantPackageDialog(
  users: AdminUser[],
  usersReady: boolean,
) {
  const [grantUserId, setGrantUserId] = useQueryState(
    "adminGrantUser",
    searchParams.adminGrantUser,
  );

  const grantUser = useMemo(() => {
    const id = grantUserId.trim();
    if (!id) return null;
    return users.find((row) => row.id === id) ?? null;
  }, [grantUserId, users]);

  useEffect(() => {
    if (!usersReady || !grantUserId.trim()) return;
    if (!grantUser) {
      void setGrantUserId("");
    }
  }, [grantUser, grantUserId, setGrantUserId, usersReady]);

  return {
    grantUser,
    grantOpen: grantUser != null,
    openGrantDialog: (user: AdminUser) => void setGrantUserId(user.id),
    closeGrantDialog: () => void setGrantUserId(""),
    setGrantDialogOpen: (open: boolean) => {
      if (!open) void setGrantUserId("");
    },
  };
}