import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiError } from "@/lib/toast-api";

import {
  listUsers,
  updateUserAccess,
  type AdminUser,
} from "@/features/admin/api/users";
import type { AccessStatus } from "@/features/auth/login/api/login";

export function useAdminUsers(options?: {
  deleted?: boolean;
  enabled?: boolean;
}) {
  const deleted = options?.deleted === true;
  return useQuery({
    queryKey: ["admin", "users", deleted ? "deleted" : "active"],
    queryFn: () => listUsers({ deleted }),
    enabled: options?.enabled !== false,
  });
}

export function useUpdateUserAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "users", "access"],
    mutationFn: ({
      userId,
      accessStatus,
    }: {
      userId: string;
      accessStatus: AccessStatus;
    }) =>
      updateUserAccess(userId, {
        accessStatus,
        accessSource: accessStatus === "ACTIVE" ? "ADMIN" : undefined,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData<{ users: AdminUser[] }>(
        ["admin", "users"],
        (prev) => {
          if (!prev) return prev;
          return {
            users: prev.users.map((user) =>
              user.id === data.user.id ? data.user : user,
            ),
          };
        },
      );
      toast.success("წვდომა განახლდა");
    },
    onError: (error) => {
      toastApiError(error, "წვდომის განახლება ვერ მოხერხდა.");
    },
  });
}
