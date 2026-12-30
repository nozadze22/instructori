import { tool } from "ai";
import { z } from "zod";
import type { ToolRegistry } from "../../core/registry/tool-registry.js";
import type { PlatformToolDefinition } from "../../core/types/tool.js";
import { GatewayError } from "../../gateway/errors/gateway-errors.js";
import {
  bookingCancelSchema,
  bookingCreateSchema,
  bookingIdSchema,
  examInfoSchema,
  instructorCatalogSearchSchema,
  instructorGetSchema,
} from "../../gateway/validation/request-validation.js";
import { runGatewayTool } from "./_tool-helpers.js";
import { theoryLookupTool, theoryOverviewTool } from "./theory-tools.js";

const gatewayResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), data: z.unknown() }),
  z.object({
    ok: z.literal(false),
    error: z.object({
      code: z.string(),
      message: z.string(),
      retryable: z.boolean(),
    }),
  }),
]);

const DESC = {
  instructorSearch:
    "Find real instructors. Use for find, compare, choose, book, best, top, or highest rated. Default sort is rating. If the user asks for N instructors, set limit to N. The UI will show cards.",
  instructorGet:
    "Get one instructor's public profile after the user picks a specific person.",
  bookingGet: "Get a booking by id for the authenticated user.",
  bookingCreate:
    "Create a booking after user approval. Succeeds only when Instructori API confirms creation.",
  bookingCancel:
    "Cancel a booking after user approval. Succeeds only when Instructori API confirms cancellation.",
  examInfo:
    "Practical exam slot meta/summary (license-service) and optional user watches from Instructori API.",
  userProfile:
    "Get the authenticated user's account (/auth/me) and profile row. Ignores any user id from the conversation.",
} as const;

const instructorSearchTool: PlatformToolDefinition = {
  id: "instructor.search",
  description: DESC.instructorSearch,
  inputSchema: instructorCatalogSearchSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["instructor:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC.instructorSearch,
      inputSchema: instructorCatalogSearchSchema,
      execute: async (raw) => {
        const input = instructorCatalogSearchSchema.parse(raw);
        return runGatewayTool(undefined, () =>
          deps.instructori.instructorSearch(input),
        );
      },
    });
  },
};

const instructorGetTool: PlatformToolDefinition = {
  id: "instructor.get",
  description: DESC.instructorGet,
  inputSchema: instructorGetSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["instructor:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC.instructorGet,
      inputSchema: instructorGetSchema,
      execute: async (input) =>
        runGatewayTool(undefined, () => deps.instructori.instructorGet(input)),
    });
  },
};

const bookingGetTool: PlatformToolDefinition = {
  id: "booking.get",
  description: DESC.bookingGet,
  inputSchema: bookingIdSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["booking:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC.bookingGet,
      inputSchema: bookingIdSchema,
      execute: async (input) =>
        runGatewayTool(undefined, () => deps.instructori.getBooking(input)),
    });
  },
};

const bookingCreateTool: PlatformToolDefinition = {
  id: "booking.create",
  description: DESC.bookingCreate,
  inputSchema: bookingCreateSchema,
  outputSchema: gatewayResultSchema,
  effect: "write",
  requiredPermissions: ["booking:write"],
  requiresApproval: true,
  create(deps) {
    return tool({
      description: DESC.bookingCreate,
      inputSchema: bookingCreateSchema,
      needsApproval: async () => true,
      execute: async (raw) => {
        const input = bookingCreateSchema.parse(raw);
        return runGatewayTool(undefined, () =>
          deps.instructori.createBooking(input),
        );
      },
    });
  },
};

const bookingCancelTool: PlatformToolDefinition = {
  id: "booking.cancel",
  description: DESC.bookingCancel,
  inputSchema: bookingCancelSchema,
  outputSchema: gatewayResultSchema,
  effect: "destructive",
  requiredPermissions: ["booking:cancel"],
  requiresApproval: true,
  create(deps) {
    return tool({
      description: DESC.bookingCancel,
      inputSchema: bookingCancelSchema,
      needsApproval: async () => true,
      execute: async (raw) => {
        const input = bookingCancelSchema.parse(raw);
        return runGatewayTool(undefined, () =>
          deps.instructori.cancelBooking(input),
        );
      },
    });
  },
};

const examInfoTool: PlatformToolDefinition = {
  id: "exam.info",
  description: DESC.examInfo,
  inputSchema: examInfoSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["exam:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC.examInfo,
      inputSchema: examInfoSchema,
      execute: async (raw) => {
        const input = examInfoSchema.parse(raw);
        return runGatewayTool(undefined, () => deps.instructori.examInfo(input));
      },
    });
  },
};

const userProfileTool: PlatformToolDefinition = {
  id: "user.profile",
  description: DESC.userProfile,
  inputSchema: z.object({}),
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["profile:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC.userProfile,
      inputSchema: z.object({}),
      execute: async () =>
        runGatewayTool(undefined, async () => {
          const result = await deps.instructori.userProfile();
          const account = result.account as { userId?: string };
          if (
            account.userId &&
            account.userId !== deps.execution.userId
          ) {
            throw new GatewayError(
              "FORBIDDEN",
              "Cannot access another user's profile",
            );
          }
          return result;
        }),
    });
  },
};

const instructoriTools: PlatformToolDefinition[] = [
  instructorSearchTool,
  instructorGetTool,
  bookingGetTool,
  bookingCreateTool,
  bookingCancelTool,
  examInfoTool,
  userProfileTool,
  theoryOverviewTool,
  theoryLookupTool,
];

export function registerInstructoriTools(registry: ToolRegistry): void {
  for (const def of instructoriTools) {
    if (!registry.has(def.id)) {
      registry.register(def);
    }
  }
}

export const instructoriToolDefinitions = instructoriTools;