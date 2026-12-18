import { useMutation } from "@tanstack/react-query";

import {
  createInstructorSupport,
  type CreateInstructorSupportBody,
} from "@/features/support/api/support";
import { toastApiError } from "@/lib/toast-api";
import { toast } from "sonner";

export function useCreateInstructorSupport() {
  return useMutation({
    mutationKey: ["support", "instructor"],
    mutationFn: (body: CreateInstructorSupportBody) =>
      createInstructorSupport(body),
    onSuccess: () => {
      toast.success("მოთხოვნა მიღებულია — მალე დაგიკავშირდებით");
    },
    onError: (error) => {
      toastApiError(error, "მოთხოვნა ვერ გაიგზავნა.");
    },
  });
}