import { apiRequest } from "@/lib/api";
import type {
  AccessSource,
  AccessStatus,
  Role,
} from "@/features/auth/login/api/login";

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  accessStatus: AccessStatus;
  accessSource: AccessSource | null;
  accessGrantedAt: string | null;
  createdAt: string;
  deletedAt: string | null;
  /** Active admin free (or zero-price) entitlement, if any */
  activeFreePackageName: string | null;
};

export type ListUsersResponse = {
  users: AdminUser[];
  deletedCount: number;
};

export type UpdateUserAccessResponse = {
  user: AdminUser;
};

export async function listUsers(options?: {
  deleted?: boolean;
}): Promise<ListUsersResponse> {
  const params = new URLSearchParams();
  if (options?.deleted) params.set("deleted", "true");
  const qs = params.toString();
  return apiRequest<ListUsersResponse>(
    qs ? `/admin/users?${qs}` : "/admin/users",
    {
      method: "GET",
    },
  );
}

export async function updateUserAccess(
  userId: string,
  data: {
    accessStatus: AccessStatus;
    accessSource?: AccessSource;
  },
): Promise<UpdateUserAccessResponse> {
  return apiRequest<UpdateUserAccessResponse>(
    `/admin/users/${userId}/access`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}
