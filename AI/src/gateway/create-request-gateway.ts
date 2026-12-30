import type { WorkerEnv } from "../env.js";
import { AuthenticationService } from "./auth/authentication-service.js";
import { AuthorizationService } from "./auth/authorization-service.js";
import {
  InstructoriApiClient,
  LicenseApiClient,
  TheoryApiClient,
} from "./client/instructori-api-client.js";
import { loadGatewayConfig } from "./config.js";
import { TrustedContextResolver } from "./context/trusted-context-resolver.js";
import {
  createInstructoriGateway,
  type InstructoriGatewayImpl,
} from "./instructori-gateway.js";
import type { InstructoriGateway } from "../core/interfaces/instructori-gateway.js";
import type { AgentExecutionContext } from "../core/types/execution-context.js";
import type { AuthenticatedPrincipal } from "./auth/authentication-service.js";

export type RequestGatewayBundle = {
  execution: AgentExecutionContext;
  principal: AuthenticatedPrincipal;
  instructori: InstructoriGateway;
  config: ReturnType<typeof loadGatewayConfig>;
};

export async function createRequestGateway(options: {
  request: Request;
  agentId: string;
  env: WorkerEnv;
  fetchImpl?: typeof fetch;
}): Promise<RequestGatewayBundle> {
  const config = loadGatewayConfig(options.env);
  const authentication = new AuthenticationService(config, options.fetchImpl);
  const authorization = new AuthorizationService();
  const trustedContext = new TrustedContextResolver(authorization);

  const token = authentication.extractAccessToken(options.request);
  const principal = await authentication.authenticate(options.request);
  const { execution } = trustedContext.resolve({
    request: options.request,
    agentId: options.agentId,
    principal,
  });

  const accessToken =
    principal.source === "jwt" ? principal.accessToken : token;

  const apiClient = new InstructoriApiClient({
    config,
    ...(accessToken ? { accessToken } : {}),
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  });
  const licenseClient = new LicenseApiClient(config, options.fetchImpl);
  const theoryClient = new TheoryApiClient(config, options.fetchImpl);

  const instructori = createInstructoriGateway({
    config,
    principal,
    permissions: execution.permissions,
    apiClient,
    licenseClient,
    theoryClient,
    authorization,
  });

  return {
    execution,
    principal,
    instructori,
    config,
  };
}

export type { InstructoriGatewayImpl };