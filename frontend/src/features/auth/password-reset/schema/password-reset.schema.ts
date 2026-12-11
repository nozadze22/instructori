import { z } from "zod";

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "ელფოსტა სავალდებულოა.")
    .email("ელფოსტის ფორმატი არასწორია."),
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const defaultForgotPasswordValues: ForgotPasswordSchema = {
  email: "",
};

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "ახალი პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს."),
    confirmPassword: z
      .string()
      .min(1, "გაიმეორე ახალი პაროლი."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "პაროლები ერთმანეთს არ ემთხვევა.",
    path: ["confirmPassword"],
  });

export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;

export const defaultResetPasswordValues: ResetPasswordSchema = {
  newPassword: "",
  confirmPassword: "",
};