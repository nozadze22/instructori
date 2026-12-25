/** Minimal shape of AIChatAgent `options` used for trusted header propagation. */
export type ChatTurnOptions = {
  headers?: Record<string, string | undefined>;
  body?: Record<string, unknown>;
};

export type StoredWsAuth = {
  accessToken?: string;
  userId?: string;
  role?: string;
};

export const WS_AUTH_STORAGE_KEY = "instructori:ws-auth";

export function authFromHandshakeUrl(url: string): StoredWsAuth {
  const parsed = new URL(url);
  const accessToken = parsed.searchParams.get("access_token")?.trim() || undefined;
  const userId =
    parsed.searchParams.get("instructori_user_id")?.trim() ||
    parsed.searchParams.get("user_id")?.trim() ||
    undefined;
  const role =
    parsed.searchParams.get("instructori_role")?.trim() ||
    parsed.searchParams.get("role")?.trim() ||
    undefined;
  return {
    ...(accessToken ? { accessToken } : {}),
    ...(userId ? { userId } : {}),
    ...(role ? { role } : {}),
  };
}

function stringField(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function authFromChatBody(
  body: Record<string, unknown> | undefined,
): StoredWsAuth {
  if (!body) {
    return {};
  }
  const accessToken =
    stringField(body.instructoriAccessToken) || stringField(body.accessToken);
  const userId =
    stringField(body.instructoriUserId) || stringField(body.userId);
  const role = stringField(body.instructoriRole) || stringField(body.role);
  return {
    ...(accessToken ? { accessToken } : {}),
    ...(userId ? { userId } : {}),
    ...(role ? { role } : {}),
  };
}

export function mergeChatAuth(
  ...parts: Array<StoredWsAuth | undefined>
): StoredWsAuth {
  const merged: StoredWsAuth = {};
  for (const part of parts) {
    if (!part) continue;
    if (part.accessToken) merged.accessToken = part.accessToken;
    if (part.userId) merged.userId = part.userId;
    if (part.role) merged.role = part.role;
  }
  return merged;
}

export function requestFromChatOptions(
  options: ChatTurnOptions | undefined,
  auth?: StoredWsAuth,
): Request {
  const headers = new Headers();
  if (options?.headers) {
    for (const [key, value] of Object.entries(options.headers)) {
      if (value !== undefined) {
        headers.set(key, value);
      }
    }
  }
  const merged = mergeChatAuth(auth, authFromChatBody(options?.body));
  if (merged.accessToken && !headers.get("x-instructori-access-token")) {
    headers.set("x-instructori-access-token", merged.accessToken);
  }
  if (merged.userId && !headers.get("x-instructori-user-id")) {
    headers.set("x-instructori-user-id", merged.userId);
  }
  if (merged.role && !headers.get("x-instructori-role")) {
    headers.set("x-instructori-role", merged.role);
  }
  return new Request("https://instructori-ai.internal/chat-turn", { headers });
}