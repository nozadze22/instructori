"use client";

import { useQueryState } from "nuqs";

import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;

export function useProfileHeroEditQuery(enabled: boolean) {
  const [profileEdit, setProfileEdit] = useQueryState(
    "profileEdit",
    searchParams.profileEdit.withOptions(nuqsOpts),
  );

  const open = enabled && (profileEdit === "hero" || profileEdit === "rate");
  const focusRate = profileEdit === "rate";

  return {
    open,
    focusRate,
    openHero: () => void setProfileEdit("hero"),
    openRate: () => void setProfileEdit("rate"),
    close: () => void setProfileEdit(null),
    setOpen: (next: boolean) => {
      if (!next) void setProfileEdit(null);
    },
  };
}