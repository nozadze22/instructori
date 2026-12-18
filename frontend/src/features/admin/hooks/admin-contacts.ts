import { useQuery } from "@tanstack/react-query";

import {
  listAdminContacts,
  type AdminContactFilter,
} from "@/features/admin/api/contacts";

export function useAdminContacts(channel: AdminContactFilter = "support") {
  return useQuery({
    queryKey: ["admin", "contacts", channel],
    queryFn: () => listAdminContacts({ channel }),
    refetchInterval: 60_000,
  });
}