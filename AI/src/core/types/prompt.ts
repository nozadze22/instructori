import { z } from "zod";

export const promptVersionSchema = z
  .string()
  .regex(/^\d+\.\d+\.\d+$/, "Prompt version must be semver major.minor.patch");

export const promptRecordSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(/^[a-z][a-z0-9.-]*$/),
  version: promptVersionSchema,
  content: z.string().min(1),
  description: z.string().optional(),
});

export type PromptRecord = z.infer<typeof promptRecordSchema>;

export type PromptKey = `${string}@${string}`;

export function promptKey(id: string, version: string): PromptKey {
  return `${id}@${version}`;
}