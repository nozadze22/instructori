import { z } from "zod";
import { KNOWLEDGE_SOURCE_CATEGORIES } from "../../core/interfaces/knowledge-retrieval.js";

export const knowledgeFormatSchema = z.enum([
  "TEXT",
  "MARKDOWN",
  "JSON",
  "FAQ",
]);

export const ingestDocumentInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1).max(300),
  category: z.enum(KNOWLEDGE_SOURCE_CATEGORIES),
  format: knowledgeFormatSchema,
  locale: z.string().min(2).max(16).default("ka-GE"),
  version: z.number().int().min(1).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  sourceUri: z.string().url().optional(),
  rawContent: z.string().min(1).max(500_000),
});

export type IngestDocumentInput = z.infer<typeof ingestDocumentInputSchema>;

const faqSchema = z.object({
  items: z
    .array(
      z.object({
        question: z.string().min(1),
        answer: z.string().min(1),
      }),
    )
    .min(1),
});

export function extractTextFromDocument(
  format: z.infer<typeof knowledgeFormatSchema>,
  rawContent: string,
): string {
  switch (format) {
    case "TEXT":
    case "MARKDOWN":
      return rawContent;
    case "JSON": {
      const parsed = JSON.parse(rawContent) as unknown;
      if (typeof parsed === "string") {
        return parsed;
      }
      return JSON.stringify(parsed, null, 2);
    }
    case "FAQ": {
      const faq = faqSchema.parse(JSON.parse(rawContent));
      return faq.items
        .map((item) => `Q: ${item.question}\nA: ${item.answer}`)
        .join("\n\n");
    }
    default:
      return rawContent;
  }
}