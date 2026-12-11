import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiError } from "@/lib/toast-api";

import {
  createPlatformService,
  deletePlatformService,
  grantInstructorEntitlement,
  listAdminPlatformServices,
  listInstructorEntitlements,
  revokeInstructorEntitlement,
  updatePlatformService,
  type AdminPlatformService,
  type CreatePlatformServiceInput,
  type GrantInstructorEntitlementInput,
  type UpdatePlatformServiceInput,
} from "@/features/admin/api/platform-services";

export function useAdminPlatformServices() {
  return useQuery({
    queryKey: ["admin", "platform-services"],
    queryFn: () => listAdminPlatformServices(),
  });
}

export function useCreatePlatformService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "platform-services", "create"],
    mutationFn: (input: CreatePlatformServiceInput) =>
      createPlatformService(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "platform-services"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["platform-services", "catalog"],
      });
      toast.success("პაკეტი შეიქმნა");
    },
    onError: (error) => {
      toastApiError(error, "პაკეტის შექმნა ვერ მოხერხდა.");
    },
  });
}

export function useUpdatePlatformService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "platform-services", "update"],
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePlatformServiceInput;
    }) => updatePlatformService(id, input),
    onSuccess: (data) => {
      queryClient.setQueryData<AdminPlatformService[]>(
        ["admin", "platform-services"],
        (prev) => {
          if (!prev) return prev;
          return prev.map((row) => (row.id === data.id ? data : row));
        },
      );
      void queryClient.invalidateQueries({
        queryKey: ["admin", "platform-services"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["platform-services", "catalog"],
      });
      toast.success("პაკეტი განახლდა");
    },
    onError: (error) => {
      toastApiError(error, "პაკეტის განახლება ვერ მოხერხდა.");
    },
  });
}

export function useDeletePlatformService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "platform-services", "delete"],
    mutationFn: (id: string) => deletePlatformService(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<AdminPlatformService[]>(
        ["admin", "platform-services"],
        (prev) => prev?.filter((row) => row.id !== id) ?? prev,
      );
      void queryClient.invalidateQueries({
        queryKey: ["admin", "platform-services"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["platform-services", "catalog"],
      });
      toast.success("პაკეტი წაიშალა");
    },
    onError: (error) => {
      toastApiError(
        error,
        "პაკეტის წაშლა ვერ მოხერხდა. თუ უკვე არის გადახდები, გამორთე პაკეტი.",
      );
    },
  });
}

export function useInstructorEntitlements(instructorId: string | null) {
  return useQuery({
    queryKey: ["admin", "instructor-entitlements", instructorId],
    queryFn: () => listInstructorEntitlements(instructorId!),
    enabled: Boolean(instructorId),
  });
}

export function useGrantInstructorEntitlement(instructorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "instructor-entitlements", "grant", instructorId],
    mutationFn: (input: GrantInstructorEntitlementInput) =>
      grantInstructorEntitlement(instructorId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "instructor-entitlements", instructorId],
      });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("უფასო პაკეტი მიენიჭა");
    },
    onError: (error) => {
      toastApiError(error, "პაკეტის მინიჭება ვერ მოხერხდა.");
    },
  });
}

export function useRevokeInstructorEntitlement(instructorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["admin", "instructor-entitlements", "revoke", instructorId],
    mutationFn: (entitlementId: string) =>
      revokeInstructorEntitlement(entitlementId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "instructor-entitlements", instructorId],
      });
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("პაკეტის წვდომა გაუქმდა");
    },
    onError: (error) => {
      toastApiError(error, "პაკეტის გაუქმება ვერ მოხერხდა.");
    },
  });
}