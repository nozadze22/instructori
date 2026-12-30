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
  theoryOverview(input: TheoryOverviewInput): Promise<TheoryOverviewResult>;
  theoryLookup(input: TheoryLookupInput): Promise<TheoryLookupResult>;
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

export type TheoryOverviewInput = {
  license?: string | undefined;
};

export type TheoryOverviewResult = {
  licenseCategory: string;
  answersHidden: boolean;
  totalQuestions: number;
  ticketCount: number;
  topics: Array<{
    ticketNumber: number;
    title: string;
    questionCount: number;
  }>;
};

export type TheoryLookupInput = {
  license?: string | undefined;
  query?: string | undefined;
  sourceId?: string | undefined;
  ticketNumber?: number | undefined;
  questionNumber?: number | undefined;
};

export type TheoryLookupResult = {
  licenseCategory: string;
  answersHidden: boolean;
  matches: Array<{
    licenseCategory: string;
    ticketNumber: number;
    ticketTitle: string;
    questionNumber: number;
    sourceId: string | null;
    prompt: string;
    hasImage: boolean;
    options: Array<{ letter: string; text: string }>;
    correctLetter?: string;
    correctText?: string;
    explanation?: string | null;
  }>;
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
