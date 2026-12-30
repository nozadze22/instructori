export type AssistantConversationListItem = {
  id: string;
  sessionId: string;
  agentId: string;
  locale: string;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  userQuestionCount: number;
  title: string | null;
};

type ConversationCreateResponse = {
  conversation: { sessionId: string };
};

const STORAGE_KEY_PREFIX = "assistant:lastSession:";

function storageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

export function readStoredAssistantSessionId(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(storageKey(userId))?.trim();
    return value && value.length >= 8 ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredAssistantSessionId(
  userId: string,
  sessionId: string,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), sessionId);
  } catch {
    /* ignore quota / private mode */
  }
}

export async function fetchAssistantWsCredentials(): Promise<{
  accessToken: string;
  wsHost: string;
  wsProtocol: "ws" | "wss";
}> {
  const response = await fetch("/api/ai/v1/ws-credentials", {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("bootstrap_failed");
  }
  return (await response.json()) as {
    accessToken: string;
    wsHost: string;
    wsProtocol: "ws" | "wss";
  };
}

export async function listAssistantConversations(): Promise<
  AssistantConversationListItem[]
> {
  const response = await fetch("/api/ai/v1/conversations", {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("list_failed");
  }
  const json = (await response.json()) as {
    conversations?: AssistantConversationListItem[];
  };
  return json.conversations ?? [];
}

/** Prefer the newest thread that already has questions; skip empty leftover sessions. */
function pickResumeSessionId(
  conversations: AssistantConversationListItem[],
): string | undefined {
  if (conversations.length === 0) return undefined;
  return (
    conversations.find((item) => item.userQuestionCount > 0)?.sessionId ??
    conversations[0]?.sessionId
  );
}

export async function upsertAssistantConversation(
  sessionId?: string,
): Promise<string> {
  const response = await fetch("/api/ai/v1/conversations", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      locale: "ka-GE",
      ...(sessionId ? { sessionId } : {}),
    }),
  });
  if (!response.ok) {
    throw new Error("create_failed");
  }
  const json = (await response.json()) as ConversationCreateResponse;
  return json.conversation.sessionId;
}

/**
 * Resume the user's latest assistant thread. API list is authoritative;
 * localStorage is only a fallback if listing fails.
 */
export async function resolveAssistantSessionId(userId: string): Promise<string> {
  let latestFromApi: string | undefined;
  try {
    const conversations = await listAssistantConversations();
    latestFromApi = pickResumeSessionId(conversations);
  } catch {
    latestFromApi = undefined;
  }

  const candidate =
    latestFromApi ?? readStoredAssistantSessionId(userId) ?? undefined;

  const sessionId = await upsertAssistantConversation(candidate);
  writeStoredAssistantSessionId(userId, sessionId);
  return sessionId;
}

export async function createNewAssistantSession(userId: string): Promise<string> {
  const sessionId = await upsertAssistantConversation();
  writeStoredAssistantSessionId(userId, sessionId);
  return sessionId;
}

export async function setAssistantConversationTitle(
  sessionId: string,
  title: string,
): Promise<void> {
  const response = await fetch(
    `/api/ai/v1/conversations/${encodeURIComponent(sessionId)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title }),
    },
  );
  if (!response.ok) {
    throw new Error("title_failed");
  }
}
