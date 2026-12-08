import { apiRequest } from "@/lib/api";

export type AdminPlatformService = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceGel: number;
  durationDays: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CreatePlatformServiceInput = {
  slug: string;
  name: string;
  description?: string;
  priceGel: number;
  durationDays?: number | null;
  isActive?: boolean;
  sortOrder?: number;
};

export type UpdatePlatformServiceInput = {
  name?: string;
  description?: string | null;
  priceGel?: number;
  durationDays?: number | null;
  isActive?: boolean;
  sortOrder?: number;
};

export async function listAdminPlatformServices() {
  return apiRequest<AdminPlatformService[]>("/admin/platform-services", {
    method: "GET",
  });
}

export async function createPlatformService(
  body: CreatePlatformServiceInput,
) {
  return apiRequest<AdminPlatformService>("/admin/platform-services", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updatePlatformService(
  id: string,
  body: UpdatePlatformServiceInput,
) {
  return apiRequest<AdminPlatformService>(`/admin/platform-services/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}