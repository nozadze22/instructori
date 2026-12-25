import type { GatewaySafeError } from "../../core/interfaces/instructori-gateway.js";
import { ApiContractGapError, GatewayError } from "./gateway-errors.js";

/** Map errors to LLM-safe payloads (no stack traces, secrets, or raw HTML). */
export function mapErrorForAgent(err: unknown): GatewaySafeError {
  if (err instanceof ApiContractGapError) {
    return {
      code: err.code,
      message: err.message,
      retryable: false,
    };
  }

  if (err instanceof GatewayError) {
    return {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
    };
  }

  return {
    code: "INTERNAL",
    message: "An unexpected error occurred while calling Instructori services.",
    retryable: false,
  };
}

export function okResult<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function errResult(err: unknown): { ok: false; error: GatewaySafeError } {
  return { ok: false, error: mapErrorForAgent(err) };
}