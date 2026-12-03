import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiError } from "@/lib/toast-api";

import {
  broadcastSystemMessage,
  deleteSystemMessageBroadcast,
  listSystemMessageBroadcasts,
  updateSystemMessageBroadcast,
} from "@/features/admin/api/system-messages";
import type { BroadcastSystemMessageSchema } from "@/features/admin/schema/system-message.schema";

const listKey = ["admin", "system-messages", "list"] as const;

export function useSystemMessageBroadcasts() {
  return useQuery({
    queryKey: listKey,
    queryFn: listSystemMessageBroadcasts,
    staleTime: 30_000,
  });
}

export function useBroadcastSystemMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["admin", "system-messages", "broadcast"],
    mutationFn: (data: BroadcastSystemMessageSchema) =>
      broadcastSystemMessage(data),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: listKey });
      toast.success(
        `გაგზავნილია ${result.recipientCount.toLocaleString("ka-GE")} მომხმარებელზე`,
      );
    },
    onError: (error) => {
      toastApiError(error, "სისტემური შეტყობინების გაგზავნა ვერ მოხერხდა.");
    },
  });
}

export function useUpdateSystemMessageBroadcast() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Pick<BroadcastSystemMessageSchema, "title" | "body">;
    }) => updateSystemMessageBroadcast(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: listKey });
      toast.success("სისტემური შეტყობინება განახლდა.");
    },
    onError: (error) => {
      toastApiError(error, "სისტემური შეტყობინების განახლება ვერ მოხერხდა.");
    },
  });
}

export function useDeleteSystemMessageBroadcast() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSystemMessageBroadcast(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: listKey });
      toast.success("სისტემური შეტყობინება წაიშალა.");
    },
    onError: (error) => {
      toastApiError(error, "სისტემური შეტყობინების წაშლა ვერ მოხერხდა.");
    },
  });
}