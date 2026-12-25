/** High-level Instructori operations — implemented via HTTP APIs only (no Prisma). */
export interface InstructoriGateway {
  instructorSearch(
    input: InstructorSearchInput,
  ): Promise<InstructorCatalogPreview>;
  instructorGet(input: InstructorGetInput): Promise<InstructorPublicProfile>;
  getBooking(input: BookingGetInput): Promise<BookingRecord>;
  createBooking(input: BookingCreateInput): Promise<BookingRecord>;
  cancelBooking(input: BookingCancelInput): Promise<BookingCancelResult>;
  examInfo(input: ExamInfoInput): Promise<ExamInfoResult>;
  userProfile(): Promise<UserProfileResult>;
}

export type InstructorSearchInput = {
  sort?: "rating" | "newest" | "oldest" | undefined;
  limit?: number | undefined;
};

export type InstructorCatalogPreview = {
  items: unknown[];
  total: number;
  limit: number;
};

export type InstructorGetInput = {
  instructorId: string;
};

export type InstructorPublicProfile = Record<string, unknown>;

export type BookingGetInput = {
  bookingId: string;
};

export type BookingCreateInput = {
  instructorId?: string | undefined;
  scheduledAt?: string | undefined;
  notes?: string | undefined;
};

export type BookingCancelInput = {
  bookingId: string;
  reason?: string | undefined;
};

export type BookingRecord = Record<string, unknown>;

export type BookingCancelResult = {
  bookingId: string;
  status: "cancelled";
};

export type ExamInfoInput = {
  city?: string | undefined;
  categoryCode?: number | undefined;
  includeUserWatches?: boolean | undefined;
};

export type ExamInfoResult = {
  meta?: unknown;
  summary?: unknown;
  watches?: unknown[];
  bookingUrl?: string;
};

export type UserProfileResult = {
  account: unknown;
  profile: unknown | null;
};

/** Safe error surface returned to tools (no stack traces). */
export type GatewaySafeError = {
  code: string;
  message: string;
  retryable: boolean;
};

export function isGatewaySafeError(value: unknown): value is GatewaySafeError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value
  );
}

export type GatewayToolResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: GatewaySafeError };
