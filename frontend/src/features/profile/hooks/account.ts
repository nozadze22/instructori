import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  deleteAccount,
  deactivateAccount,
  type DeleteAccountRequest,
} from "@/features/profile/api/account";
import { humanizeApiError } from "@/lib/api-errors";

export function useDeactivateAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationKey: ["account", "deactivate"],
    mutationFn: () => deactivateAccount(),
    onSuccess: () => {
      queryClient.clear();
      toast.success("ანგარიში დევაქტივირებულია");
      router.replace("/login?reason=deactivated");
    },
    onError: (error: Error) => {
      toast.error("დევაქტივაცია ვერ მოხერხდა", {
        description: humanizeApiError(error),
      });
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationKey: ["account", "delete"],
    mutationFn: (body: DeleteAccountRequest) => deleteAccount(body),
    onSuccess: () => {
      queryClient.clear();
      toast.success("ანგარიში წაშლილია");
      router.replace("/");
    },
    onError: (error: Error) => {
      toast.error("ანგარიშის წაშლა ვერ მოხერხდა", {
        description: humanizeApiError(error),
      });
    },
  });
}