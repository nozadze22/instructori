import type {
  BookingCancelInput,
  BookingCancelResult,
  BookingCreateInput,
  BookingGetInput,
  BookingRecord,
  ExamInfoInput,
  ExamInfoResult,
  InstructorCatalogPreview,
  InstructorGetInput,
  InstructoriGateway,
  InstructorPublicProfile,
  InstructorSearchInput,
  TheoryLookupInput,
  TheoryLookupResult,
  TheoryOverviewInput,
  TheoryOverviewResult,
  UserProfileResult,
} from "../core/interfaces/instructori-gateway.js";
import { ApiContractGapError } from "./errors/gateway-errors.js";
import { authUserSchema } from "./contracts/auth.js";
import {
  instructorCatalogPreviewSchema,
  instructorPublicProfileSchema,
} from "./contracts/instructor.js";
import {
  sanitizeInstructorCatalog,
  toPublicInstructorCard,
} from "./sanitize-instructor.js";
import { profileSchema } from "./contracts/profile.js";
import {
  InstructoriApiClient,
  LicenseApiClient,
  TheoryApiClient,
} from "./client/instructori-api-client.js";
import {
  sanitizeTheoryLookup,
  sanitizeTheoryOverview,
} from "./sanitize-theory.js";
import type { GatewayConfig } from "./config.js";
import type { AuthenticatedPrincipal } from "./auth/authentication-service.js";
import { AuthorizationService, PERMISSIONS } from "./auth/authorization-service.js";
import {
  bookingCancelSchema,
  bookingCreateSchema,
  bookingIdSchema,
  examInfoSchema,
  instructorCatalogSearchSchema,
  instructorGetSchema,
  parseInput,
  theoryLookupSchema,
  theoryOverviewSchema,
} from "./validation/request-validation.js";

export type InstructoriGatewayOptions = {
  config: GatewayConfig;
  principal: AuthenticatedPrincipal;
  permissions: readonly string[];
  apiClient: InstructoriApiClient;
  licenseClient: LicenseApiClient;
  theoryClient: TheoryApiClient;
  authorization?: AuthorizationService;
};

export class InstructoriGatewayImpl implements InstructoriGateway {
  private readonly authz: AuthorizationService;

  constructor(private readonly options: InstructoriGatewayOptions) {
    this.authz = options.authorization ?? new AuthorizationService();
  }

  async instructorSearch(
    input: InstructorSearchInput,
  ): Promise<InstructorCatalogPreview> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.INSTRUCTOR_READ,
      "instructor.search",
    );
    const parsed = parseInput(
      instructorCatalogSearchSchema,
      input,
      "instructor.search",
    );

    const useAuthenticatedCatalog =
      this.options.principal.source === "jwt" &&
      this.options.principal.user.accessStatus === "ACTIVE";

    const sort = parsed.sort ?? "rating";

    const raw = useAuthenticatedCatalog
      ? await this.options.apiClient.requestJson<unknown>({
          method: "GET",
          path: "/instructors",
          query: {
            sort,
          },
        })
      : await this.options.apiClient.requestJson<unknown>({
          method: "GET",
          path: "/public/instructors/catalog-preview",
          query: {
            sort,
            limit: parsed.limit,
          },
        });

    const limit = parsed.limit ?? 6;

    if (useAuthenticatedCatalog) {
      const items = Array.isArray(raw) ? raw : [];
      return sanitizeInstructorCatalog({
        items: items.slice(0, limit),
        total: items.length,
        limit,
      });
    }

    const parsedPreview = instructorCatalogPreviewSchema.parse(raw);
    return sanitizeInstructorCatalog({
      items: parsedPreview.items.slice(0, limit),
      total: parsedPreview.total,
      limit,
    });
  }

  async instructorGet(
    input: InstructorGetInput,
  ): Promise<InstructorPublicProfile> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.INSTRUCTOR_READ,
      "instructor.get",
    );
    const { instructorId } = parseInput(
      instructorGetSchema,
      input,
      "instructor.get",
    );

    const useAuthPath =
      this.options.principal.source === "jwt" &&
      this.options.principal.user.accessStatus === "ACTIVE";

    const raw = await this.options.apiClient.requestJson<unknown>({
      method: "GET",
      path: useAuthPath
        ? `/instructors/${encodeURIComponent(instructorId)}`
        : `/public/instructors/${encodeURIComponent(instructorId)}`,
    });

    const profile = instructorPublicProfileSchema.parse(raw);
    return toPublicInstructorCard(profile);
  }

  async getBooking(input: BookingGetInput): Promise<BookingRecord> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.BOOKING_READ,
      "booking.get",
    );
    parseInput(bookingIdSchema, input, "booking.get");
    throw new ApiContractGapError(
      "booking.get",
      "No booking GET endpoint exists on Instructori API yet. Required contract: GET /bookings/:id scoped to authenticated user.",
    );
  }

  async createBooking(input: BookingCreateInput): Promise<BookingRecord> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.BOOKING_WRITE,
      "booking.create",
    );
    if (this.options.principal.source === "jwt") {
      this.authz.assertActiveUser(
        this.options.principal.user,
        "create bookings",
      );
    }
    parseInput(bookingCreateSchema, input, "booking.create");
    throw new ApiContractGapError(
      "booking.create",
      "No booking CREATE endpoint exists on Instructori API yet. Required contract: POST /bookings with server-side ownership checks.",
    );
  }

  async cancelBooking(
    input: BookingCancelInput,
  ): Promise<BookingCancelResult> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.BOOKING_CANCEL,
      "booking.cancel",
    );
    if (this.options.principal.source === "jwt") {
      this.authz.assertActiveUser(
        this.options.principal.user,
        "cancel bookings",
      );
    }
    parseInput(bookingCancelSchema, input, "booking.cancel");
    throw new ApiContractGapError(
      "booking.cancel",
      "No booking CANCEL endpoint exists on Instructori API yet. Required contract: POST/PATCH /bookings/:id/cancel with idempotency.",
    );
  }

  async examInfo(input: ExamInfoInput): Promise<ExamInfoResult> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.EXAM_READ,
      "exam.info",
    );
    const parsed = parseInput(examInfoSchema, input, "exam.info");

    const meta = await this.options.licenseClient.getJson<unknown>(
      "/public/exam-slots/meta",
    );
    const summary = await this.options.licenseClient.getJson<unknown>(
      "/public/exam-slots/summary",
      {
        city: parsed.city,
        categoryCode: parsed.categoryCode,
      },
    );

    let watches: unknown[] | undefined;
    if (
      parsed.includeUserWatches &&
      this.options.principal.source === "jwt"
    ) {
      this.authz.assertActiveUser(
        this.options.principal.user,
        "read exam watches",
      );
      const list = await this.options.apiClient.requestJson<unknown>({
        method: "GET",
        path: "/exam-slot-watches",
      });
      watches = Array.isArray(list) ? list : [];
    }

    const bookingUrl =
      typeof meta === "object" &&
      meta !== null &&
      "bookingUrl" in meta &&
      typeof (meta as { bookingUrl?: string }).bookingUrl === "string"
        ? (meta as { bookingUrl: string }).bookingUrl
        : undefined;

    return {
      meta,
      summary,
      ...(watches !== undefined ? { watches } : {}),
      ...(bookingUrl !== undefined ? { bookingUrl } : {}),
    };
  }

  async userProfile(): Promise<UserProfileResult> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.PROFILE_READ,
      "user.profile",
    );

    if (this.options.principal.source !== "jwt") {
      throw new ApiContractGapError(
        "user.profile",
        "Profile requires a valid Instructori access token.",
      );
    }

    this.authz.assertActiveUser(
      this.options.principal.user,
      "read profile",
    );

    const account = authUserSchema.parse(
      await this.options.apiClient.requestJson({
        method: "GET",
        path: "/auth/me",
      }),
    );

    let profile: unknown | null = null;
    try {
      profile = profileSchema.parse(
        await this.options.apiClient.requestJson({
          method: "GET",
          path: "/profile",
        }),
      );
    } catch {
      profile = null;
    }

    return { account, profile };
  }

  async theoryOverview(
    input: TheoryOverviewInput,
  ): Promise<TheoryOverviewResult> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.THEORY_READ,
      "theory.overview",
    );
    const parsed = parseInput(theoryOverviewSchema, input, "theory.overview");
    const raw = await this.options.theoryClient.postJson<unknown>(
      "/api/internal/assistant/theory/overview",
      {
        ...(parsed.license ? { license: parsed.license } : {}),
        userId: this.trustedUserId(),
      },
    );
    return sanitizeTheoryOverview(raw);
  }

  async theoryLookup(input: TheoryLookupInput): Promise<TheoryLookupResult> {
    this.authz.assertPermission(
      this.options.permissions,
      PERMISSIONS.THEORY_READ,
      "theory.lookup",
    );
    const parsed = parseInput(theoryLookupSchema, input, "theory.lookup");
    const raw = await this.options.theoryClient.postJson<unknown>(
      "/api/internal/assistant/theory/lookup",
      {
        ...(parsed.license ? { license: parsed.license } : {}),
        ...(parsed.query ? { query: parsed.query } : {}),
        ...(parsed.sourceId ? { sourceId: parsed.sourceId } : {}),
        ...(parsed.ticketNumber != null
          ? { ticketNumber: parsed.ticketNumber }
          : {}),
        ...(parsed.questionNumber != null
          ? { questionNumber: parsed.questionNumber }
          : {}),
        userId: this.trustedUserId(),
      },
    );
    return sanitizeTheoryLookup(raw);
  }

  private trustedUserId(): string {
    return this.options.principal.source === "jwt"
      ? this.options.principal.user.userId
      : this.options.principal.userId;
  }
}

export function createInstructoriGateway(
  options: InstructoriGatewayOptions,
): InstructoriGateway {
  return new InstructoriGatewayImpl(options);
}