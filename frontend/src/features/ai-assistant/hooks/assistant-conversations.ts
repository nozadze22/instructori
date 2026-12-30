"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createNewAssistantSession,
  listAssistantConversations,
  setAssistantConversationTitle,
  upsertAssistantConversation,
  writeStoredAssistantSessionId,
  type AssistantConversationListItem,
} from "@/features/ai-assistant/api/conversations";
import {
  ASSISTANT_UNTITLED_CONVERSATION,
  conversationTitleFromQuestion,
} from "@/features/ai-assistant/lib/assistant-conversation-title";
import { assistantConversationsQueryKey } from "@/features/ai-assistant/lib/assistant-limits";

export function useAssistantConversations(enabled: boolean) {
  return useQuery({
    queryKey: assistantConversationsQueryKey,
    queryFn: listAssistantConversations,
    enabled,
  });
}

export function useInvalidateAssistantConversations() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: assistantConversationsQueryKey });
}

export function useCreateAssistantConversation(userId: string) {
  const invalidate = useInvalidateAssistantConversations();
  return useMutation({
    mutationFn: () => createNewAssistantSession(userId),
    onSuccess: () => {
      void invalidate();
    },
  });
}

export function useOpenAssistantConversation(userId: string) {
  const invalidate = useInvalidateAssistantConversations();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const next = await upsertAssistantConversation(sessionId);
      writeStoredAssistantSessionId(userId, next);
      return next;
    },
    onSuccess: () => {
      void invalidate();
    },
  });
}

export function useSyncAssistantConversationTitle(
  sessionId: string,
  firstQuestion: string | null,
) {
  const queryClient = useQueryClient();
  const title = firstQuestion
    ? conversationTitleFromQuestion(firstQuestion)
    : null;

  return useMutation({
    mutationFn: async () => {
      if (!title || title === ASSISTANT_UNTITLED_CONVERSATION) return;
      await setAssistantConversationTitle(sessionId, title);
    },
    onMutate: () => {
      if (!title || title === ASSISTANT_UNTITLED_CONVERSATION) return;
      queryClient.setQueryData<AssistantConversationListItem[]>(
        assistantConversationsQueryKey,
        (current) =>
          current?.map((item) =>
            item.sessionId === sessionId && !item.title?.trim()
              ? { ...item, title }
              : item,
          ),
      );
    },
  });
}
