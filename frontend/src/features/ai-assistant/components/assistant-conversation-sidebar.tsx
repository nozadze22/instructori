"use client";

import { MessageSquarePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AssistantConversationListItem } from "@/features/ai-assistant/api/conversations";
import { conversationTitleFromQuestion } from "@/features/ai-assistant/lib/assistant-conversation-title";
import { ASSISTANT_MAX_USER_QUESTIONS } from "@/features/ai-assistant/lib/assistant-limits";
import { cn } from "@/lib/utils";

function formatWhen(value: string | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("ka-GE", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function visibleConversations(
  items: AssistantConversationListItem[],
  activeSessionId: string,
): AssistantConversationListItem[] {
  return items.filter(
    (item) =>
      item.sessionId === activeSessionId || (item.userQuestionCount ?? 0) > 0,
  );
}

type AssistantConversationSidebarProps = {
  conversations: AssistantConversationListItem[];
  activeSessionId: string;
  loading?: boolean;
  newChatPending?: boolean;
  onNewChat: () => void;
  onSelect: (sessionId: string) => void;
};

export function AssistantConversationSidebar({
  conversations,
  activeSessionId,
  loading,
  newChatPending,
  onNewChat,
  onSelect,
}: AssistantConversationSidebarProps) {
  const items = visibleConversations(conversations, activeSessionId);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border/50 p-3">
        <Button
          type="button"
          className="h-10 w-full rounded-xl"
          disabled={newChatPending}
          onClick={onNewChat}
        >
          <MessageSquarePlus className="size-4" />
          ახალი ჩატი
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {loading ? (
          <p className="text-muted-foreground px-2 py-4 text-xs">იტვირთება…</p>
        ) : null}
        {!loading && items.length === 0 ? (
          <p className="text-muted-foreground px-2 py-4 text-xs leading-relaxed">
            ჯერ საუბარი არ არის. დაწერე კითხვა ან გახსენი ახალი ჩატი.
          </p>
        ) : null}
        <ul className="space-y-1">
          {items.map((item) => {
            const active = item.sessionId === activeSessionId;
            const count = Math.min(
              item.userQuestionCount ?? 0,
              ASSISTANT_MAX_USER_QUESTIONS,
            );
            return (
              <li key={item.sessionId}>
                <button
                  type="button"
                  onClick={() => onSelect(item.sessionId)}
                  className={cn(
                    "w-full rounded-xl px-3 py-2.5 text-left transition-colors",
                    active
                      ? "bg-primary/10 text-foreground ring-1 ring-primary/20"
                      : "hover:bg-muted/40",
                  )}
                >
                  <p className="truncate text-sm font-medium">
                    {conversationTitleFromQuestion(item.title)}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">
                    {count}/{ASSISTANT_MAX_USER_QUESTIONS} კითხვა
                    {item.lastMessageAt
                      ? ` · ${formatWhen(item.lastMessageAt)}`
                      : ""}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
