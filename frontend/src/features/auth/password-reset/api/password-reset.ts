import { apiRequest } from "@/lib/api";

export async function requestPasswordReset(
  email: string,
  turnstileToken?: string,
): Promise<{ ok: true }> {
  return apiRequest<{ ok: true }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({
      email,
      ...(turnstileToken !== undefined ? { turnstileToken } : {}),
    }),
  });
}

export async function resetPassword(input: {
  token: string;
  newPassword: string;
  confirmPassword: string;
  turnstileToken?: string;
}): Promise<{ ok: true }> {
  const { turnstileToken, ...rest } = input;
  return apiRequest<{ ok: true }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      ...rest,
      ...(turnstileToken !== undefined ? { turnstileToken } : {}),
    }),
  });
}