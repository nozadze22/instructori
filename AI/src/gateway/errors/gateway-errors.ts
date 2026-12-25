export type GatewayErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "NETWORK"
  | "BACKEND_UNAVAILABLE"
  | "API_NOT_AVAILABLE"
  | "INTERNAL";

export class GatewayError extends Error {
  readonly code: GatewayErrorCode;
  readonly retryable: boolean;
  readonly status?: number;

  constructor(
    code: GatewayErrorCode,
    message: string,
    options?: { retryable?: boolean; status?: number; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = "GatewayError";
    this.code = code;
    this.retryable = options?.retryable ?? false;
    if (options?.status !== undefined) {
      this.status = options.status;
    }
  }
}

export class ApiContractGapError extends GatewayError {
  readonly contractId: string;

  constructor(contractId: string, message: string) {
    super("API_NOT_AVAILABLE", message, { retryable: false });
    this.name = "ApiContractGapError";
    this.contractId = contractId;
  }
}