import { useQuery } from "@tanstack/react-query";

import {
  listStudents,
  type ListStudentsParams,
} from "@/features/admin/api/students";

export function useAdminStudents(params: ListStudentsParams) {
  return useQuery({
    queryKey: ["admin", "students", params],
    queryFn: () => listStudents(params),
  });
}