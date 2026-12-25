import {
  TRUSTED_CONTEXT_HEADERS,
} from "../../core/context/resolve-trusted-context.js";
import {
  agentExecutionContextSchema,
  type AgentExecutionContext,
  type TenantContext,
} from "../../core/types/execution-context.js";
import type { AuthorizationService } from "../auth/authorization-service.js";
import type { AuthenticatedPrincipal } from "../auth/authentication-service.js";

export type ResolvedTrustedContext = {
  execution: AgentExecutionContext;
  principal: AuthenticatedPrincipal;
};

function header(request: Request, name: string): string | undefined {
  const value = request.headers.get(name)?.trim();
  return value || undefined;
}

export class TrustedContextResolver {
  constructor(private readonly authorization: AuthorizationService) {}

  resolve(options: {
    request: Request;
    agentId: string;
    principal: AuthenticatedPrincipal;
  }): ResolvedTrustedContext {
    const permissions = this.authorization.derivePermissions(
      options.principal,
    );

    const userId =
      options.principal.source === "jwt"
        ? options.principal.user.userId
        : options.principal.userId;

    const role =
      options.principal.source === "jwt"
        ? options.principal.user.role
        : options.principal.role;

    const tenantId = header(options.request, TRUSTED_CONTEXT_HEADERS.tenantId);
    const organizationId = header(
      options.request,
      TRUSTED_CONTEXT_HEADERS.organizationId,
    );

    let tenant: TenantContext | undefined;
    if (tenantId || organizationId) {
      tenant = {
        ...(tenantId ? { tenantId } : {}),
        ...(organizationId ? { organizationId } : {}),
      };
    }

    const execution = agentExecutionContextSchema.parse({
      requestId:
        header(options.request, TRUSTED_CONTEXT_HEADERS.requestId) ??
        crypto.randomUUID(),
      agentId: options.agentId,
      userId,
      locale:
        header(options.request, TRUSTED_CONTEXT_HEADERS.locale) ?? "ka-GE",
      role,
      permissions,
      sessionId:
        header(options.request, TRUSTED_CONTEXT_HEADERS.sessionId) ??
        crypto.randomUUID(),
      ...(tenant ? { tenant } : {}),
    });

    return { execution, principal: options.principal };
  }
}