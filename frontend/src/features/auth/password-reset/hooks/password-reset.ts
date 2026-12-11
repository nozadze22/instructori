"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { toastApiError } from "@/lib/toast-api";
import {
  requestPasswordReset,
  resetPassword,
} from "../api/password-reset";

export function useForgotPassword() {
  return useMutation({
    mutationKey: ["auth", "forgot-password"],
    mutationFn: ({
      email,
      turnstileToken,
    }: {
      email: string;
      turnstileToken?: string;
    }) => requestPasswordReset(email, turnstileToken),
    onError: (error: Error) => {
      toastApiError(error, "მოთხოვნა ვერ გაიგზავნა. სცადე ხელახლა.");
    },
  });
}

export function useResetPassword() {
  const router = useRouter();

  return useMutation({
    mutationKey: ["auth", "reset-password"],
    mutationFn: (input: {
      token: string;
      newPassword: string;
      confirmPassword: string;
      turnstileToken?: string;
    }) => resetPassword(input),
    onSuccess: () => {
      toast.success("პაროლი განახლდა — შედი ახალი პაროლით.");
      router.replace("/login?reason=password_reset");
    },
    onError: (error: Error) => {
      toastApiError(error, "პაროლის შეცვლა ვერ მოხერხდა.");
    },
  });
}