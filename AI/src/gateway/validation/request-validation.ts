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