import { apiRequest } from "@/lib/api";

export const DELETE_ACCOUNT_CONFIRMATION = "DELETE_MY_ACCOUNT";

export async function deactivateAccount(): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>("/auth/account/deactivate", {
    method: "POST",
  });
}

export type DeleteAccountRequest = {
  password: string;
  confirmation: string;
};

export async function deleteAccount(
  body: DeleteAccountRequest,
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>("/auth/account/delete", {
    method: "POST",
    body: JSON.stringify(body),
  });
}