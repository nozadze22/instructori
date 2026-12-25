import { z } from "zod";

export const modelProfileIdSchema = z.enum([
  "fast",
  "balanced",
  "multilingual",
]);

export type ModelProfileId = z.infer<typeof modelProfileIdSchema>;

/** Chat model ids per vendor — agents only reference `modelProfile` ids. */
export const modelProfileSchema = z.object({
  id: modelProfileIdSchema,
  description: z.string().min(1),
  workersAiModelId: z.string().min(1),
  openaiModelId: z.string().min(1),
  groqModelId: z.string().min(1),
});

export type ModelProfile = z.infer<typeof modelProfileSchema>;