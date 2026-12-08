import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiError } from "@/lib/toast-api";

import {
  createPlatformService,
  listAdminPlatformServices,
  updatePlatformService,
  type AdminPlatformService,
  type CreatePlatformServiceInput,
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