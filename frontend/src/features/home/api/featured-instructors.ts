import { apiRequest } from "@/lib/api";

export type FeaturedInstructor = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  city: string | null;
  bio: string | null;
  phone: string | null;
  email: string | null;
  rating: {
    average: number;
    count: number;
  };
};

export function getFeaturedInstructors(limit = 6) {
  return apiRequest<FeaturedInstructor[]>(
    `/public/instructors/featured?limit=${limit}`,
    { method: "GET" },
  );
}