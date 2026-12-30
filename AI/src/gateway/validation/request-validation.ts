import { z } from "zod";
import { GatewayError } from "../errors/gateway-errors.js";

export function parseInput<T>(
  schema: z.ZodType<T>,
  input: unknown,
  label: string,
): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new GatewayError(
      "VALIDATION",
      `Invalid ${label}: ${parsed.error.issues.map((i) => i.message).join("; ")}`,
    );
  }
  return parsed.data;
}

export const uuidLikeIdSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

export const instructorCatalogSearchSchema = z.object({
  sort: z.enum(["rating", "newest", "oldest"]).optional(),
  limit: z.number().int().min(1).max(50).optional(),
});

export const instructorGetSchema = z.object({
  instructorId: uuidLikeIdSchema,
});

export const bookingIdSchema = z.object({
  bookingId: uuidLikeIdSchema,
});

export const bookingCreateSchema = z.object({
  instructorId: uuidLikeIdSchema.optional(),
  scheduledAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

export const bookingCancelSchema = z.object({
  bookingId: uuidLikeIdSchema,
  reason: z.string().max(500).optional(),
});

export const examInfoSchema = z.object({
  city: z.string().max(120).optional(),
  categoryCode: z.number().int().min(1).max(99).optional(),
  includeUserWatches: z.boolean().optional(),
});

const licenseCategorySchema = z
  .string()
  .trim()
  .min(1)
  .max(8)
  .regex(/^[A-Za-z0-9]+$/);

export const theoryOverviewSchema = z.object({
  license: licenseCategorySchema.optional(),
});

export const theoryLookupInputSchema = z.object({
  license: licenseCategorySchema.optional(),
  query: z.string().trim().min(3).max(200).optional(),
  sourceId: z.string().trim().min(1).max(80).optional(),
  ticketNumber: z.number().int().min(1).max(500).optional(),
  questionNumber: z.number().int().min(1).max(200).optional(),
});

export const theoryLookupSchema = theoryLookupInputSchema.refine(
  (value) =>
    Boolean(value.sourceId) ||
    Boolean(value.query) ||
    (value.ticketNumber != null && value.questionNumber != null),
  {
    message: "Provide sourceId, query, or ticketNumber with questionNumber",
  },
);