import { z } from "zod";

import {
  INSTRUCTOR_SUPPORT_CATEGORIES,
  instructorSupportNeedsPaymentReference,
} from "@/features/support/api/support";

export const instructorSupportSchema = z
  .object({
    category: z.enum(INSTRUCTOR_SUPPORT_CATEGORIES, {
      message: "აირჩიე პრობლემის ტიპი",
    }),
    paymentReference: z
      .string()
      .trim()
      .max(200, "ძალიან გრძელია"),
    message: z
      .string()
      .trim()
      .min(10, "აღწერე მოკლედ რა მოხდა (მინიმუმ 10 სიმბოლო)")
      .max(8000, "შეტყობინება ძალიან გრძელია"),
  })
  .superRefine((data, ctx) => {
    if (!instructorSupportNeedsPaymentReference(data.category)) return;
    if (data.paymentReference.length < 1) {
      ctx.addIssue({
        code: "custom",
        message: "მიუთითე ინვოისის ნომერი",
        path: ["paymentReference"],
      });
    }
  });

export type InstructorSupportSchema = z.infer<typeof instructorSupportSchema>;