import { apiRequest } from "@/lib/api";

export type AdminContactChannel = "instructor_support" | "public";

export type AdminContactItem = {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  channel: AdminContactChannel;
};

export type AdminContactFilter = "all" | "support" | "public";

export type ListAdminContactsResponse = {
  items: AdminContactItem[];
  supportUnreadHint: number;
};

export async function listAdminContacts(options?: {
  channel?: AdminContactFilter;
  limit?: number;
}): Promise<ListAdminContactsResponse> {
  const params = new URLSearchParams();
  if (options?.channel) params.set("channel", options.channel);
  if (options?.limit != null) params.set("limit", String(options.limit));
  const qs = params.toString();
  return apiRequest<ListAdminContactsResponse>(
    qs ? `/admin/contacts?${qs}` : "/admin/contacts",
    { method: "GET" },
  );
}