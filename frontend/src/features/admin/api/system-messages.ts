import { apiRequest } from "@/lib/api";
import type { BroadcastSystemMessageSchema } from "@/features/admin/schema/system-message.schema";
import type { SystemMessageAudience } from "@/features/admin/schema/system-message.schema";

export type BroadcastSystemMessageResponse = {
  ok: boolean;
  recipientCount: number;
  id?: string;
};

export type SystemMessageBroadcastItem = {
  id: string;
  title: string;
  body: string;
  audience: SystemMessageAudience;
  recipientCount: number;
  createdAt: string;
  updatedAt: string;
  adminFullName: string;
};

export type SystemMessageBroadcastListResponse = {
  items: SystemMessageBroadcastItem[];
};

export async function broadcastSystemMessage(
  data: BroadcastSystemMessageSchema,
): Promise<BroadcastSystemMessageResponse> {
  return apiRequest<BroadcastSystemMessageResponse>("/admin/system-messages", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function listSystemMessageBroadcasts(): Promise<SystemMessageBroadcastListResponse> {
  return apiRequest<SystemMessageBroadcastListResponse>(
    "/admin/system-messages",
    { method: "GET" },
  );
}

export async function updateSystemMessageBroadcast(
  id: string,
  data: Pick<BroadcastSystemMessageSchema, "title" | "body">,
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/admin/system-messages/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteSystemMessageBroadcast(
  id: string,
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/admin/system-messages/${id}`, {
    method: "DELETE",
  });
}