"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAgent } from "agents/react";
import {
  getToolApproval,
  getToolOutput,
  getToolPartState,
  useAgentChat,
} from "@cloudflare/ai-chat/react";
import { isToolUIPart, type UIMessage } from "ai";
import {
  Bot,
  Loader2,
  Maximize2,
  MessageSquare,
  PanelLeft,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";

import { AuthGate } from "@/features/auth/components/auth-gate";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { ensureApiSession } from "@/lib/ensure-api-session";
import { AI_TRUSTED_HEADERS } from "@/features/ai-assistant/lib/trusted-headers";
import { resolveBrowserAgentEndpoint } from "@/features/ai-assistant/lib/agent-connection";
import { ASSISTANT_DISPLAY } from "@/features/ai-assistant/lib/assistant-meta";
import {
  messageText,
  sanitizeAssistantText,
} from "@/features/ai-assistant/lib/assistant-message-text";
import {
  instructorCardsFromToolPart,
  instructorLookupFailed,
  isInstructorLookupPart,
} from "@/features/ai-assistant/lib/instructor-tool-results";
import { AssistantInstructorCards } from "@/features/ai-assistant/components/assistant-instructor-cards";
import {
  activeAssistantToolParts,
  AssistantChatStatusRow,
} from "@/features/ai-assistant/components/assistant-chat-status";
import { useStreamReveal } from "@/features/ai-assistant/hooks/use-stream-reveal";
import {
  assistantToolRunningLabel,
  getAssistantToolPartId,
} from "@/features/ai-assistant/lib/assistant-tool-labels";
import { AssistantChatLoadingShell } from "@/features/ai-assistant/components/assistant-chat-loading-shell";
import { AssistantConversationSidebar } from "@/features/ai-assistant/components/assistant-conversation-sidebar";
import {
  fetchAssistantWsCredentials,
  resolveAssistantSessionId,
} from "@/features/ai-assistant/api/conversations";
import {
  useAssistantConversations,
  useCreateAssistantConversation,
  useInvalidateAssistantConversations,
  useOpenAssistantConversation,
  useSyncAssistantConversationTitle,
} from "@/features/ai-assistant/hooks/assistant-conversations";
import { ASSISTANT_MAX_USER_QUESTIONS } from "@/features/ai-assistant/lib/assistant-limits";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type WsCredentials = {
  accessToken: string;
  wsHost: string;
  wsProtocol: "ws" | "wss";
};

const QUICK_PROMPTS = [
  "როგორ ვიპოვო ინსტრუქტორი?",
  "როგორ მოვემზადო თეორიის გამოცდისთვის?",
  "სად ვნახო პრაქტიკული გამოცდის თავისუფალი ადგილები?",
] as const;

function AiAssistantChat(props: {
  sessionId: string;
  credentials: WsCredentials;
  userId: string;
  role: string;
  pendingSend: string | null;
  onPendingSendConsumed: () => void;
  onRolloverToNewChat: (text: string) => void;
  onOpenSidebar: () => void;
  fill?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  showSidebarToggle?: boolean;
}) {
  return <AiAssistantChatLive {...props} />;
}

function AiAssistantChatLive({
  sessionId,
  credentials,
  userId,
  role,
  pendingSend,
  onPendingSendConsumed,
  onRolloverToNewChat,
  onOpenSidebar,
  fill = false,
  onClose,
  onExpand,
  showSidebarToggle = false,
}: {
  sessionId: string;
  credentials: WsCredentials;
  userId: string;
  role: string;
  pendingSend: string | null;
  onPendingSendConsumed: () => void;
  onRolloverToNewChat: (text: string) => void;
  onOpenSidebar: () => void;
  fill?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  showSidebarToggle?: boolean;
}) {
  const endpoint = useMemo(
    () => resolveBrowserAgentEndpoint(sessionId),
    [sessionId],
  );

  const agent = useAgent({
    ...endpoint,
    query: {
      access_token: credentials.accessToken,
      instructori_user_id: userId,
      instructori_role: role,
    },
  });

  const prepareHeaders = useCallback(() => {
    const headers: Record<string, string> = {
      [AI_TRUSTED_HEADERS.sessionId]: sessionId,
      [AI_TRUSTED_HEADERS.locale]: "ka-GE",
      [AI_TRUSTED_HEADERS.accessToken]: credentials.accessToken,
      [AI_TRUSTED_HEADERS.userId]: userId,
      [AI_TRUSTED_HEADERS.role]: role,
    };
    return headers;
  }, [credentials.accessToken, role, sessionId, userId]);

  const chatHeaders = useMemo(() => prepareHeaders(), [prepareHeaders]);

  const {
    messages,
    sendMessage,
    status,
    error,
    addToolApprovalResponse,
  } = useAgentChat({
    agent,
    credentials: "include",
    headers: chatHeaders,
    throttle: 16,
    resume: true,
    getInitialMessages: null,
    prepareSendMessagesRequest: () => ({
      headers: chatHeaders,
      body: {
        instructoriAccessToken: credentials.accessToken,
        instructoriUserId: userId,
        instructoriRole: role,
      },
    }),
  });

  const [draft, setDraft] = useState("");
  const queuedSendRef = useRef<string | null>(null);
  const sendingRef = useRef(false);
  const socketReady = agent.identified;
  const busy = status === "submitted" || status === "streaming";
  const invalidateConversations = useInvalidateAssistantConversations();
  const userQuestionCount = messages.filter(
    (message) => message.role === "user",
  ).length;
  const firstUserQuestion = useMemo(() => {
    const first = messages.find((message) => message.role === "user");
    return first ? messageText(first).trim() : null;
  }, [messages]);
  const syncTitle = useSyncAssistantConversationTitle(
    sessionId,
    firstUserQuestion,
  );
  const syncedTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (!firstUserQuestion) {
      syncedTitleRef.current = null;
      return;
    }
    if (syncedTitleRef.current === firstUserQuestion) return;
    syncedTitleRef.current = firstUserQuestion;
    void syncTitle.mutateAsync().catch(() => {
      /* title stays optimistic in the list; next open can retry */
    });
  }, [firstUserQuestion, syncTitle]);
  const atQuestionLimit = userQuestionCount >= ASSISTANT_MAX_USER_QUESTIONS;
  const prevStatusRef = useRef(status);
  const showFooterThinking =
    busy &&
    (messages.length === 0 || messages[messages.length - 1]?.role === "user");

  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollTailKey = useMemo(() => {
    if (messages.length === 0) return "0";
    const last = messages[messages.length - 1]!;
    const rawLen = messageText(last).length;
    const streamLen =
      last.role === "assistant" && status === "streaming"
        ? sanitizeAssistantText(messageText(last), { streaming: true }).length
        : rawLen;
    return `${messages.length}:${last.id}:${rawLen}:${streamLen}:${status}`;
  }, [messages, status]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: status === "streaming" || status === "submitted" ? "auto" : "smooth",
      block: "end",
    });
  }, [scrollTailKey, showFooterThinking, status]);

  const scrollChatToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({
      behavior: status === "streaming" || status === "submitted" ? "auto" : "smooth",
      block: "end",
    });
  }, [status]);

  useEffect(() => {
    const wasBusy =
      prevStatusRef.current === "submitted" ||
      prevStatusRef.current === "streaming";
    prevStatusRef.current = status;
    if (wasBusy && status === "ready") {
      void invalidateConversations();
    }
  }, [invalidateConversations, status]);

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current) return;
    if (userQuestionCount >= ASSISTANT_MAX_USER_QUESTIONS) {
      setDraft("");
      onRolloverToNewChat(trimmed);
      return;
    }
    setDraft("");
    if (!socketReady || busy || agent.connectionError) {
      queuedSendRef.current = trimmed;
      return;
    }
    sendingRef.current = true;
    void Promise.resolve(sendMessage({ text: trimmed })).finally(() => {
      sendingRef.current = false;
    });
  };

  useEffect(() => {
    if (!pendingSend) return;
    queuedSendRef.current = pendingSend;
    onPendingSendConsumed();
  }, [onPendingSendConsumed, pendingSend]);

  useEffect(() => {
    const queued = queuedSendRef.current;
    if (!queued || !socketReady || busy || agent.connectionError) return;
    if (sendingRef.current) return;
    queuedSendRef.current = null;
    sendingRef.current = true;
    void Promise.resolve(sendMessage({ text: queued })).finally(() => {
      sendingRef.current = false;
    });
  }, [agent.connectionError, busy, sendMessage, socketReady, status]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submitText(draft);
  };

  const connected = socketReady && !agent.connectionError;

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-3",
        fill && "h-full min-h-0 gap-0",
      )}
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>შეცდომა</AlertTitle>
          <AlertDescription>
            {error.message || "ჩატის სერვისი ვერ დაუკავშირდა."}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card
        className={cn(
          "flex min-w-0 max-w-full flex-col gap-0 overflow-hidden border-border/70 bg-surface py-0 shadow-none",
          fill
            ? "h-full min-h-0 flex-1 rounded-none border-0"
            : "max-h-[min(72vh,40rem)] min-h-[min(60vh,32rem)] rounded-[1.75rem]",
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={cn(
                "size-9 shrink-0 rounded-xl",
                showSidebarToggle ? null : "hidden",
              )}
              onClick={onOpenSidebar}
              aria-label="საუბრები"
            >
              <PanelLeft className="size-4" />
            </Button>
            <div className="bg-primary/12 text-primary hidden size-10 shrink-0 items-center justify-center rounded-2xl ring-1 ring-primary/15 sm:flex">
              <Bot className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {ASSISTANT_DISPLAY.name}
              </p>
              <p className="text-muted-foreground truncate text-xs">
                {userQuestionCount}/{ASSISTANT_MAX_USER_QUESTIONS} კითხვა
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
                connected
                  ? "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300"
                  : "bg-amber-500/10 text-amber-800 ring-1 ring-amber-500/25 dark:text-amber-200",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  connected ? "bg-emerald-500" : "animate-pulse bg-amber-500",
                )}
                aria-hidden
              />
              {connected ? "ონლაინ" : "კავშირი…"}
            </span>
            {onExpand ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                onClick={onExpand}
                aria-label="სრულ გვერდზე გახსნა"
              >
                <Maximize2 className="size-4" />
              </Button>
            ) : null}
            {onClose ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-full"
                onClick={onClose}
                aria-label="დახურვა"
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </div>
        </header>

        <div className="assistant-chat-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 [scrollbar-gutter:stable]">
          <div
            className={cn(
              "mx-auto flex min-h-full w-full min-w-0 max-w-3xl flex-col",
              messages.length > 0 ? "justify-end" : "justify-center",
            )}
          >
            {messages.length === 0 ? (
              <ChatEmptyState
                disabled={busy || !connected}
                onPick={submitText}
              />
            ) : null}

            {messages.map((message, index) => (
              <ChatMessageRow
                key={message.id}
                message={message}
                index={index}
                messages={messages}
                status={status}
                busy={busy}
                addToolApprovalResponse={addToolApprovalResponse}
                onStreamTick={scrollChatToBottom}
              />
            ))}

            {showFooterThinking ? <AssistantChatStatusRow /> : null}
            <div ref={bottomRef} className="h-1" aria-hidden />
          </div>
        </div>

        {atQuestionLimit ? (
          <div className="border-t border-amber-500/20 bg-amber-500/8 px-4 py-2 text-center text-xs text-amber-900 dark:text-amber-100">
            ამ ჩატში 40 კითხვის ლიმიტი ამოიწურა. შემდეგი კითხვა ახალ ჩატში
            გაიხსნება.
          </div>
        ) : null}

        <footer
          className={cn(
            "shrink-0 border-t border-border/50 bg-surface",
            "px-3 pt-3 sm:px-5 sm:pt-4",
            "pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-4",
          )}
        >
          <form className="mx-auto w-full max-w-3xl" onSubmit={onSubmit}>
            <div
              className={cn(
                "flex items-end gap-2 rounded-[1.35rem] border border-border bg-surface p-1.5",
                "shadow-[0_8px_28px_-18px_rgba(15,23,42,0.35)]",
                "transition-[border-color,box-shadow] focus-within:border-primary/45",
                "focus-within:shadow-[0_0_0_4px_color-mix(in_oklch,var(--primary)_16%,transparent)]",
              )}
            >
              <div className="flex min-h-11 flex-1 items-center gap-2.5 pl-2.5 sm:pl-3">
                <MessageSquare
                  className="hidden size-4 shrink-0 text-primary sm:block"
                  aria-hidden
                />
                <Textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={
                    atQuestionLimit
                      ? "შემდეგი კითხვა ახალ ჩატში გაიგზავნება…"
                      : "დაწერე შეტყობინება…"
                  }
                  rows={1}
                  readOnly={!connected}
                  className={cn(
                    "max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent",
                    "px-0 py-2.5 text-[15px] leading-relaxed text-foreground shadow-none",
                    "placeholder:text-muted-foreground focus-visible:ring-0",
                    "disabled:bg-transparent disabled:opacity-100",
                  )}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      submitText(draft);
                    }
                  }}
                />
              </div>
              <Button
                type="submit"
                size="icon"
                className={cn(
                  "mb-0.5 size-11 shrink-0 rounded-full",
                  "disabled:opacity-100",
                  draft.trim() && connected
                    ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_color-mix(in_oklch,var(--primary)_80%,transparent)] hover:bg-primary/90"
                    : "bg-primary/12 text-primary hover:bg-primary/12",
                )}
                disabled={!draft.trim() || !connected}
                aria-label="გაგზავნა"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <SendHorizontal className="size-4" />
                )}
              </Button>
            </div>
            <p className="text-muted-foreground mt-2 hidden px-1 text-[11px] sm:block">
              Enter — გაგზავნა · Shift+Enter — ახალი ხაზი
            </p>
          </form>
        </footer>
      </Card>

      {agent.connectionError ? (
        <Alert variant="destructive">
          <AlertTitle>კავშირი</AlertTitle>
          <AlertDescription>
            {agent.connectionError.reason || agent.connectionError.message}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

function ChatEmptyState({
  disabled,
  onPick,
}: {
  disabled: boolean;
  onPick: (text: string) => void;
}) {
  return (
    <div className="mx-auto mb-6 w-full max-w-md text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
        <Sparkles className="size-7" aria-hidden />
      </div>
      <p className="mt-4 text-sm font-medium text-foreground">
        რით შემიძლია დაგეხმარო?
      </p>
      <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
        {ASSISTANT_DISPLAY.capabilities}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="rounded-full border-border/80 bg-surface-container-low/80 text-xs font-normal"
            onClick={() => onPick(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>
    </div>
  );
}

function ChatMessageRow({
  message,
  index,
  messages,
  status,
  busy,
  addToolApprovalResponse,
  onStreamTick,
}: {
  message: UIMessage;
  index: number;
  messages: UIMessage[];
  status: string;
  busy: boolean;
  addToolApprovalResponse: (args: {
    id: string;
    approved: boolean;
    reason?: string;
  }) => void;
  onStreamTick: () => void;
}) {
  const isUser = message.role === "user";
  const prev = messages[index - 1];
  const next = messages[index + 1];
  const prevSame = prev?.role === message.role;
  const nextSame = next?.role === message.role;
  const isLast = index === messages.length - 1;
  const isStreaming =
    !isUser &&
    isLast &&
    (status === "streaming" || status === "submitted");
  const rawText = messageText(message);
  const sanitized = useMemo(
    () =>
      isUser
        ? rawText
        : sanitizeAssistantText(rawText, { streaming: isStreaming }),
    [isUser, rawText, isStreaming],
  );
  const displayText = useStreamReveal(sanitized, isStreaming, message.id);
  const toolParts = message.parts.filter(isToolUIPart);
  const hasVisibleText = Boolean(displayText.trim());
  const showBubble = hasVisibleText;
  const inlineStatus =
    !isUser && isLast && busy && !hasVisibleText;

  useEffect(() => {
    if (isStreaming && hasVisibleText) {
      onStreamTick();
    }
  }, [displayText.length, hasVisibleText, isStreaming, onStreamTick]);
  const instructors = toolParts.flatMap((part) =>
    instructorCardsFromToolPart({
      ...part,
      output: getToolOutput(part) ?? part.output,
    }),
  );
  const lookupFailed = toolParts.some(instructorLookupFailed);

  const statusPreparingText =
    inlineStatus && activeAssistantToolParts(message.parts).length === 0;

  return (
    <div className="w-full min-w-0 max-w-full">
      {inlineStatus ? (
        <div
          className={cn(
            "flex w-full min-w-0 items-start gap-1.5 sm:gap-2",
            prevSame ? "mt-1" : "mt-3",
          )}
        >
          <div className="hidden w-7 shrink-0 sm:block">
            <Avatar className="size-7">
              <AvatarFallback className="bg-surface-container-high text-primary">
                <Bot className="size-3.5" />
              </AvatarFallback>
            </Avatar>
          </div>
          <AssistantChatStatusRow
            parts={message.parts}
            preparingText={statusPreparingText}
            alignWithAvatar
            className="min-w-0 flex-1"
          />
        </div>
      ) : null}
      {showBubble ? (
        <MessageBubble
          isUser={isUser}
          prevSame={prevSame}
          nextSame={nextSame}
          isStreaming={isStreaming && hasVisibleText}
        >
          <AssistantMessageBody
            text={displayText}
            isUser={isUser}
            showCursor={isStreaming && hasVisibleText}
          />
        </MessageBubble>
      ) : null}
      {lookupFailed ? (
        <p className="text-muted-foreground mt-2 pl-0 text-xs sm:pl-9">
          ინსტრუქტორების სია ახლა ვერ ჩაიტვირთა. სცადე ხელახლა.
        </p>
      ) : null}
      <AssistantInstructorCards instructors={instructors} />
      {toolParts
        .filter((part) => {
          if (isInstructorLookupPart(part)) {
            return false;
          }
          const state = getToolPartState(part);
          return (
            state === "waiting-approval" ||
            state === "error" ||
            Boolean(getToolApproval(part))
          );
        })
        .map((part, partIndex) => (
          <ToolPartCard
            key={`${message.id}-tool-${partIndex}`}
            part={part}
            onApprove={(id) =>
              addToolApprovalResponse({ id, approved: true })
            }
            onDeny={(id) =>
              addToolApprovalResponse({
                id,
                approved: false,
                reason: "user_denied",
              })
            }
          />
        ))}
    </div>
  );
}

function AssistantMessageBody({
  text,
  isUser,
  showCursor = false,
}: {
  text: string;
  isUser: boolean;
  showCursor?: boolean;
}) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words">{text}</p>;
  }

  const blocks = text.split("\n");
  return (
    <div className="min-w-0 space-y-1.5 break-words">
      {blocks.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }
        const bullet = trimmed.match(/^([•\-*]|\d+[.)])\s+(.*)$/);
        if (bullet) {
          const isLastLine = index === blocks.length - 1;
          return (
            <p key={index} className="flex min-w-0 gap-2">
              <span className="mt-0.5 shrink-0 text-primary">•</span>
              <span className="min-w-0 break-words">
                {bullet[2]}
                {showCursor && isLastLine ? <StreamCursor /> : null}
              </span>
            </p>
          );
        }
        const isLastLine = index === blocks.length - 1;
        return (
          <p key={index} className="whitespace-pre-wrap break-words">
            {trimmed}
            {showCursor && isLastLine ? <StreamCursor /> : null}
          </p>
        );
      })}
      {showCursor && blocks.every((line) => !line.trim()) ? (
        <StreamCursor />
      ) : null}
    </div>
  );
}

function StreamCursor() {
  return (
    <span
      className="bg-primary ml-0.5 inline-block h-[1em] w-0.5 shrink-0 animate-[stream-cursor_1s_ease-in-out_infinite] align-text-bottom opacity-90"
      aria-hidden
    />
  );
}

function MessageBubble({
  children,
  isUser,
  prevSame,
  nextSame,
  isStreaming = false,
}: {
  children: React.ReactNode;
  isUser: boolean;
  prevSame: boolean;
  nextSame: boolean;
  isStreaming?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 max-w-full",
        isUser ? "justify-end" : "justify-start",
        prevSame ? "mt-1" : "mt-3",
      )}
    >
      <div
        className={cn(
          "flex w-fit max-w-[min(100%,36rem)] min-w-0 items-end gap-1.5 sm:gap-2",
          isUser && "flex-row-reverse",
        )}
      >
        {!isUser ? (
          <div className="hidden w-7 shrink-0 sm:block">
            {nextSame ? null : (
              <Avatar className="size-7">
                <AvatarFallback className="bg-surface-container-high text-primary">
                  <Bot className="size-3.5" />
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        ) : null}
        <div
          className={cn(
            "min-w-0 max-w-full overflow-hidden px-3 py-2 text-[13px] leading-5 break-words shadow-[0_8px_24px_-16px_rgba(0,0,0,0.45)] sm:px-3.5 sm:text-[13.5px]",
            isUser
              ? cn(
                  "bg-primary text-primary-foreground",
                  prevSame && nextSame
                    ? "rounded-2xl"
                    : prevSame
                      ? "rounded-2xl rounded-tr-md"
                      : "rounded-2xl rounded-br-md",
                )
              : cn(
                  "bg-surface-container-high text-foreground ring-1 ring-border/80",
                  isStreaming &&
                    "ring-primary/25 shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_12%,transparent)]",
                  prevSame && nextSame
                    ? "rounded-2xl"
                    : prevSame
                      ? "rounded-2xl rounded-tl-md"
                      : "rounded-2xl rounded-bl-md",
                ),
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function ToolPartCard({
  part,
  onApprove,
  onDeny,
}: {
  part: Parameters<typeof getToolPartState>[0];
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
}) {
  const state = getToolPartState(part);
  const approval = getToolApproval(part);
  const toolId = getAssistantToolPartId(part);
  const toolLabel = toolId ? assistantToolRunningLabel(toolId) : "მოქმედება";
  return (
    <div className="mt-2 flex w-full justify-start pl-0 sm:pl-9">
      <div className="max-w-[85%] rounded-xl border border-border/60 bg-surface-container-low px-3 py-2 text-xs text-muted-foreground">
        <span className="text-foreground font-medium">
          {approval && state === "waiting-approval"
            ? `საჭიროა დადასტურება · ${toolLabel}`
            : toolLabel}
        </span>
        {approval && state === "waiting-approval" ? (
          <div className="mt-2 flex gap-2">
            <Button size="sm" type="button" onClick={() => onApprove(approval.id)}>
              დადასტურება
            </Button>
            <Button
              size="sm"
              type="button"
              variant="outline"
              onClick={() => onDeny(approval.id)}
            >
              უარყოფა
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AiAssistantPage({
  variant = "page",
  onClose,
  onExpand,
}: {
  variant?: "page" | "drawer";
  onClose?: () => void;
  onExpand?: () => void;
} = {}) {
  const isDrawer = variant === "drawer";
  const { data: me } = useGetMe();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<WsCredentials | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [newChatPending, setNewChatPending] = useState(false);
  const [pendingSend, setPendingSend] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const conversationsQuery = useAssistantConversations(Boolean(me?.userId));
  const createConversation = useCreateAssistantConversation(me?.userId ?? "");
  const openConversation = useOpenAssistantConversation(me?.userId ?? "");

  const ready = useMemo(
    () => Boolean(sessionId && credentials),
    [sessionId, credentials],
  );

  useEffect(() => {
    if (!me?.userId) return;
    let cancelled = false;
    (async () => {
      try {
        await ensureApiSession();
        const [credJson, nextSessionId] = await Promise.all([
          fetchAssistantWsCredentials(),
          resolveAssistantSessionId(me.userId),
        ]);
        if (cancelled) return;
        setCredentials(credJson);
        setSessionId(nextSessionId);
      } catch {
        if (!cancelled) {
          setBootstrapError("ასისტენტის ინიციალიზაცია ვერ მოხერხდა. სცადე ხელახლა.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [me?.userId]);

  const onNewChat = useCallback(async () => {
    if (!me?.userId || newChatPending || createConversation.isPending) return;
    setNewChatPending(true);
    try {
      const nextSessionId = await createConversation.mutateAsync();
      setBootstrapError(null);
      setPendingSend(null);
      setSessionId(nextSessionId);
      setSidebarOpen(false);
    } catch {
      setBootstrapError("ახალი საუბარი ვერ დაიწყო. სცადე ხელახლა.");
    } finally {
      setNewChatPending(false);
    }
  }, [createConversation, me?.userId, newChatPending]);

  const onSelectConversation = useCallback(
    async (nextSessionId: string) => {
      if (!me?.userId || nextSessionId === sessionId) {
        setSidebarOpen(false);
        return;
      }
      try {
        const opened = await openConversation.mutateAsync(nextSessionId);
        setPendingSend(null);
        setSessionId(opened);
        setSidebarOpen(false);
      } catch {
        setBootstrapError("საუბარი ვერ გაიხსნა. სცადე ხელახლა.");
      }
    },
    [me?.userId, openConversation, sessionId],
  );

  const onRolloverToNewChat = useCallback(
    async (text: string) => {
      if (!me?.userId) return;
      setNewChatPending(true);
      try {
        const nextSessionId = await createConversation.mutateAsync();
        setPendingSend(text);
        setSessionId(nextSessionId);
      } catch {
        setBootstrapError("ახალი ჩატი ვერ გაიხსნა. სცადე ხელახლა.");
      } finally {
        setNewChatPending(false);
      }
    },
    [createConversation, me?.userId],
  );

  const conversationSidebarProps =
    ready && sessionId
      ? {
          conversations: conversationsQuery.data ?? [],
          activeSessionId: sessionId,
          loading: conversationsQuery.isLoading,
          newChatPending: newChatPending || createConversation.isPending,
          onNewChat: () => void onNewChat(),
          onSelect: (id: string) => void onSelectConversation(id),
        }
      : null;

  const chatPanel =
    ready && sessionId && credentials && me?.userId && me.role ? (
      <AiAssistantChat
        key={sessionId}
        sessionId={sessionId}
        credentials={credentials}
        userId={me.userId}
        role={me.role}
        pendingSend={pendingSend}
        onPendingSendConsumed={() => setPendingSend(null)}
        onRolloverToNewChat={(text) => void onRolloverToNewChat(text)}
        onOpenSidebar={() => setSidebarOpen(true)}
        fill
        onClose={isDrawer ? onClose : undefined}
        onExpand={isDrawer ? onExpand : undefined}
        showSidebarToggle={!isDrawer}
      />
    ) : null;

  const statusBlocks = (
    <>
      {loading && !bootstrapError ? (
        <AssistantChatLoadingShell fill />
      ) : null}

      {bootstrapError ? (
        <Alert variant="destructive">
          <AlertTitle>შეცდომა</AlertTitle>
          <AlertDescription>{bootstrapError}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );

  if (isDrawer) {
    return (
      <AuthGate redirectTo="/login">
        <div className="flex h-full min-h-0 flex-1 overflow-hidden">
          <aside className="flex h-full w-[min(16.5rem,42%)] shrink-0 flex-col border-r border-border/70 bg-surface">
            <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
              <p className="text-sm font-semibold">საუბრები</p>
              {onClose ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full"
                  onClick={onClose}
                  aria-label="დახურვა"
                >
                  <X className="size-4" />
                </Button>
              ) : null}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              {conversationSidebarProps ? (
                <AssistantConversationSidebar {...conversationSidebarProps} />
              ) : (
                <p className="text-muted-foreground px-4 py-4 text-xs">
                  იტვირთება…
                </p>
              )}
            </div>
          </aside>
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            {statusBlocks}
            {chatPanel}
          </div>
        </div>
      </AuthGate>
    );
  }

  return (
    <AuthGate redirectTo="/login">
      <div className="flex h-[calc(100dvh-4rem)] min-h-0 overflow-hidden">
        <aside className="hidden h-full w-[16.5rem] shrink-0 flex-col border-r border-border/70 bg-surface lg:flex">
          <div className="border-b border-border/50 px-4 py-3">
            <p className="text-sm font-semibold">საუბრები</p>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {conversationSidebarProps ? (
              <AssistantConversationSidebar {...conversationSidebarProps} />
            ) : (
              <p className="text-muted-foreground px-4 py-4 text-xs">
                იტვირთება…
              </p>
            )}
          </div>
        </aside>
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {statusBlocks}
          {chatPanel}
        </div>
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="w-[18rem] p-0">
            <SheetHeader className="border-b border-border/50 px-4 py-3">
              <SheetTitle>საუბრები</SheetTitle>
            </SheetHeader>
            {conversationSidebarProps ? (
              <AssistantConversationSidebar {...conversationSidebarProps} />
            ) : null}
          </SheetContent>
        </Sheet>
      </div>
    </AuthGate>
  );
}