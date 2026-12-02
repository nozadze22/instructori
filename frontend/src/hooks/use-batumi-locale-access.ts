"use client";

import { useGetMe } from "@/features/auth/login/hooks/login";
import { useGetProfile } from "@/features/profile/hooks/profile";
import { profileCityIsBatumi } from "@/lib/batumi-locale-access";

/** RU UI + route voice pilot: only users with profile city Batumi. */
export function useBatumiLocaleAccess() {
  const { data: me, isFetched: meFetched } = useGetMe();
  const { data: profile, isFetched: profileFetched } = useGetProfile({
    enabled: Boolean(me),
  });

  const ready =
    meFetched && (!me || profileFetched);

  const allowed = Boolean(me && profileCityIsBatumi(profile?.city));

  return { allowed, ready };
}