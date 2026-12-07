import type { LoginResponse } from "@/features/auth/login/api/login";

import { verifyEmail } from "./verify-email";

const completed = new Map<string, Promise<LoginResponse>>();

/** One in-flight verify per token (React Strict Mode / remount safe). */
export function verifyEmailOnce(token: string): Promise<LoginResponse> {
  const key = token.trim();
  if (!key) {
    return Promise.reject(new Error("Verification token is empty"));
  }

  const existing = completed.get(key);
  if (existing) {
    return existing;
  }

  const pending = verifyEmail(key).catch((error) => {
    completed.delete(key);
    throw error;
  });
  completed.set(key, pending);
  return pending;
}