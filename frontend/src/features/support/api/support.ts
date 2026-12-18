import { apiRequest } from "@/lib/api";

export const INSTRUCTOR_SUPPORT_CATEGORIES = [
  "double_charge",
  "package_not_active",
  "refund",
  "subscription",
  "technical",
  "other",
] as const;

export type InstructorSupportCategory =
  (typeof INSTRUCTOR_SUPPORT_CATEGORIES)[number];

/** Invoice / payment ref required only for these support topics */
export function instructorSupportNeedsPaymentReference(
  category: InstructorSupportCategory,
): boolean {
  return category === "refund" || category === "subscription";
}

export type CreateInstructorSupportBody = {
  category: InstructorSupportCategory;
  message: string;
  paymentReference: string;
};

export type SupportTicketCreated = {
  id: string;
  createdAt: string;
};

export async function createInstructorSupport(
  body: CreateInstructorSupportBody,
): Promise<SupportTicketCreated> {
  return apiRequest<SupportTicketCreated>("/support/instructor", {
    method: "POST",
    body: JSON.stringify(body),
  });
}