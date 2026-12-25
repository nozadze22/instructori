import { authUserSchema, type AuthUserDto } from "../contracts/auth.js";
import { InstructoriApiClient } from "../client/instructori-api-client.js";
import { GatewayError } from "../errors/gateway-errors.js";
import type { GatewayConfig } from "../config.js";

export const ACCESS_TOKEN_HEADER = "x-instructori-access-token";

export type VerifiedPrincipal = {
  source: "jwt";
  accessToken: string;
  user: AuthUserDto;
};

export type DevHeaderPrincipal = {
  source: "dev-headers";
  userId: string;
  role: AuthUserDto["role"];
};

export type AuthenticatedPrincipal = VerifiedPrincipal | DevHeaderPrincipal;

function readAccessTokenFromCookieHeader(
  cookieHeader: string | null,
): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  for (const segment of cookieHeader.split(";")) {
    const trimmed = segment.trim();
    if (!trimmed.startsWith("access_token=")) {
      continue;
    }
    const value = trimmed.slice("access_token=".length).trim();
    if (!value) {
      return undefined;
    }
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

export class AuthenticationService {
  constructor(
    private readonly config: GatewayConfig,
    private readonly fetchImpl?: typeof fetch,
  ) {}

  extractAccessToken(request: Request): string | undefined {
    const dedicated = request.headers.get(ACCESS_TOKEN_HEADER)?.trim();
    if (dedicated) {
      return dedicated;
    }
    const auth = request.headers.get("authorization")?.trim();
    if (auth?.toLowerCase().startsWith("bearer ")) {
      return auth.slice(7).trim();
    }
    const fromCookie = readAccessTokenFromCookieHeader(
      request.headers.get("cookie"),
    );
    if (fromCookie) {
      return fromCookie;
    }
    const url = new URL(request.url);
    const fromQuery = url.searchParams.get("access_token")?.trim();
    if (fromQuery && url.pathname.includes("/agents/")) {
      return fromQuery;
    }
    return undefined;
  }

  async authenticate(request: Request): Promise<AuthenticatedPrincipal> {
    const token = this.extractAccessToken(request);
    if (token) {
      const client = new InstructoriApiClient({
        config: this.config,
        accessToken: token,
        ...(this.fetchImpl ? { fetchImpl: this.fetchImpl } : {}),
      });
      const raw = await client.requestJson<unknown>({
        method: "GET",
        path: "/auth/me",
        retrySafe: true,
      });
      const parsed = authUserSchema.safeParse(raw);
      if (!parsed.success) {
        throw new GatewayError(
          "BACKEND_UNAVAILABLE",
          "Invalid auth payload from Instructori API",
        );
      }
      return {
        source: "jwt",
        accessToken: token,
        user: parsed.data,
      };
    }

    if (this.config.allowDevHeaderAuth) {
      const userId = request.headers.get("x-instructori-user-id")?.trim();
      const roleHeader = request.headers
        .get("x-instructori-role")
        ?.trim() as AuthUserDto["role"] | undefined;
      if (userId && roleHeader) {
        return {
          source: "dev-headers",
          userId,
          role: roleHeader,
        };
      }
    }

    throw new GatewayError(
      "UNAUTHORIZED",
      "Missing access token; authenticate through Instructori before using AI tools.",
    );
  }
}