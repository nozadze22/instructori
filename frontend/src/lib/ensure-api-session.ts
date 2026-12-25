import { apiRequest } from "@/lib/api";

/** Refresh access_token cookie when expired, before AI proxy routes. */
export async function ensureApiSession(): Promise<void> {
  await apiRequest("/auth/me");
}