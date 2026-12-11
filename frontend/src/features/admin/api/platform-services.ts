import { apiRequest } from "@/lib/api";

export type AdminPlatformService = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceGel: number;
  discountPercent: number | null;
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
  discountPercent?: number | null;
  durationDays?: number | null;
  isActive?: boolean;
  sortOrder?: number;
};

export type UpdatePlatformServiceInput = {
  name?: string;
  description?: string | null;
  priceGel?: number;
  discountPercent?: number | null;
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

export async function deletePlatformService(id: string) {
  return apiRequest<{ deleted: true; id: string }>(
    `/admin/platform-services/${id}`,
    { method: "DELETE" },
  );
}

export type AdminInstructorEntitlement = {
  id: string;
  instructorId: string;
  serviceId: string;
  isFree: boolean;
  customPriceGel: number | null;
  startsAt: string;
  expiresAt: string | null;
  reason: string | null;
  revokedAt: string | null;
  source: "ADMIN_GRANT" | "PAYMENT";
  grantedById: string | null;
  purchasedServiceName: string | null;
  purchasedServiceSlug: string | null;
  purchasedDurationDays: number | null;
  createdAt: string;
  updatedAt: string;
  service: {
    id: string;
    slug: string;
    name: string;
    priceGel: number;
    durationDays: number | null;
    isActive: boolean;
  };
};

export type GrantInstructorEntitlementInput = {
  serviceId: string;
  isFree?: boolean;
  durationDays?: number | null;
  expiresAt?: string | null;
  reason?: string;
};

export async function listInstructorEntitlements(instructorId: string) {
  return apiRequest<AdminInstructorEntitlement[]>(
    `/admin/platform-services/instructors/${encodeURIComponent(instructorId)}/entitlements`,
    { method: "GET" },
  );
}

export async function grantInstructorEntitlement(
  instructorId: string,
  body: GrantInstructorEntitlementInput,
) {
  return apiRequest<AdminInstructorEntitlement>(
    `/admin/platform-services/instructors/${encodeURIComponent(instructorId)}/entitlements`,
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );
}

export async function revokeInstructorEntitlement(entitlementId: string) {
  return apiRequest<{ ok: true }>(
    `/admin/platform-services/entitlements/${encodeURIComponent(entitlementId)}/revoke`,
    { method: "POST", body: JSON.stringify({}) },
  );
}