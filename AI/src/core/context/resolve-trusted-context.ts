import {
  agentExecutionContextSchema,
  type AgentExecutionContext,
  type TrustedContextInput,
} from "../types/execution-context.js";

export class TrustedContextError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TrustedContextError";
  }
}

/** Headers populated by the Instructori API gateway / auth layer — never by the model. */
export const TRUSTED_CONTEXT_HEADERS = {
  userId: "x-instructori-user-id",
  sessionId: "x-instructori-session-id",
  locale: "x-instructori-locale",
  role: "x-instructori-role",
  permissions: "x-instructori-permissions",
  tenantId: "x-instructori-tenant-id",
  organizationId: "x-instructori-organization-id",
  requestId: "x-instructori-request-id",
} as const;

export type ResolveTrustedContextOptions = {
  request: Request;
  agentId: string;
  /** Local/dev fallback when headers are absent. */
  devDefaults?: Partial<TrustedContextInput>;
};

function header(request: Request, name: string): string | undefined {
  const value = request.headers.get(name)?.trim();
  return value || undefined;
}

function parsePermissions(raw: string | undefined): readonly string[] {
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

export function resolveTrustedContext(
  options: ResolveTrustedContextOptions,
): AgentExecutionContext {
  const { request, agentId, devDefaults } = options;

  const tenantId = header(request, TRUSTED_CONTEXT_HEADERS.tenantId);
  const organizationId = header(
    request,
    TRUSTED_CONTEXT_HEADERS.organizationId,
  );

  const candidate: TrustedContextInput = {
    requestId:
      header(request, TRUSTED_CONTEXT_HEADERS.requestId) ??
      devDefaults?.requestId ??
      crypto.randomUUID(),
    agentId,
    userId:
      header(request, TRUSTED_CONTEXT_HEADERS.userId) ??
      devDefaults?.userId ??
      "anonymous",
    locale:
      header(request, TRUSTED_CONTEXT_HEADERS.locale) ??
      devDefaults?.locale ??
      "ka-GE",
    role:
      header(request, TRUSTED_CONTEXT_HEADERS.role) ??
      devDefaults?.role ??
      "guest",
    permissions:
      header(request, TRUSTED_CONTEXT_HEADERS.permissions) !== undefined
        ? parsePermissions(
            header(request, TRUSTED_CONTEXT_HEADERS.permissions),
          )
        : (devDefaults?.permissions ?? [
            "ai:chat",
            "ai:tools:read",
            "knowledge:read",
          ]),
    sessionId:
      header(request, TRUSTED_CONTEXT_HEADERS.sessionId) ??
      devDefaults?.sessionId ??
      crypto.randomUUID(),
    ...(tenantId || organizationId || devDefaults?.tenant
      ? {
          tenant:
            tenantId || organizationId
              ? {
                  ...(tenantId ? { tenantId } : {}),
                  ...(organizationId ? { organizationId } : {}),
                }
              : devDefaults!.tenant!,
        }
      : {}),
  };

  const parsed = agentExecutionContextSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new TrustedContextError(parsed.error.message);
  }
  return parsed.data;
}