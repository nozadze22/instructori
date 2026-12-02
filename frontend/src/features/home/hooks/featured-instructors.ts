import { useQuery } from "@tanstack/react-query";

import { getFeaturedInstructors } from "@/features/home/api/featured-instructors";

export const FEATURED_INSTRUCTORS_LIMIT = 10;

export function useFeaturedInstructors(limit = FEATURED_INSTRUCTORS_LIMIT) {
  return useQuery({
    queryKey: ["featured-instructors", limit],
    queryFn: () => getFeaturedInstructors(limit),
    staleTime: 60_000,
    retry: false,
  });
}