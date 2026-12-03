import { z } from "zod";

export const adminQuizMetaSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "სათაური მინიმუმ 2 სიმბოლო")
    .max(160, "მაქსიმუმ 160 სიმბოლო"),
  description: z.string().max(2000, "მაქსიმუმ 2000 სიმბოლო").optional(),
});

export type AdminQuizMetaSchema = z.infer<typeof adminQuizMetaSchema>;

export const adminQuizQuestionSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "კითხვა სავალდებულოა")
    .max(2000, "მაქსიმუმ 2000 სიმბოლო"),
  explanation: z.string().max(4000, "მაქსიმუმ 4000 სიმბოლო").optional(),
  correctOptionSortOrder: z.number().int().min(0).max(3),
  options: z
    .array(
      z.object({
        sortOrder: z.number().int().min(0).max(3),
        text: z
          .string()
          .trim()
          .min(1, "პასუხი სავალდებულოა")
          .max(500, "მაქსიმუმ 500 სიმბოლო"),
      }),
    )
    .length(4, "ზუსტად 4 პასუხი"),
});

export type AdminQuizQuestionSchema = z.infer<typeof adminQuizQuestionSchema>;

export const emptyQuestionValues: AdminQuizQuestionSchema = {
  prompt: "",
  explanation: "",
  correctOptionSortOrder: 0,
  options: [
    { sortOrder: 0, text: "" },
    { sortOrder: 1, text: "" },
    { sortOrder: 2, text: "" },
    { sortOrder: 3, text: "" },
  ],
};

export function questionToFormValues(question: {
  prompt: string;
  explanation: string | null;
  options: { sortOrder: number; text: string; isCorrect?: boolean }[];
  correctOptionId: string | null;
}): AdminQuizQuestionSchema {
  const options = [0, 1, 2, 3].map((sortOrder) => {
    const option = question.options.find((o) => o.sortOrder === sortOrder);
    return { sortOrder, text: option?.text ?? "" };
  });
  const correct =
    question.options.find((o) => o.isCorrect)?.sortOrder ??
    question.options.find((o) => o.isCorrect === true)?.sortOrder ??
    0;
  return {
    prompt: question.prompt,
    explanation: question.explanation ?? "",
    correctOptionSortOrder: correct,
    options,
  };
}
