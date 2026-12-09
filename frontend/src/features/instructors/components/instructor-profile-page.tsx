"use client";

import { LoadingFallback } from "@/components/shared/loading";
import { InstructorProfileDetail } from "@/features/instructors/components/instructor-profile-detail";
import { useInstructor } from "@/features/instructors/hooks/instructors";

export function InstructorProfilePage({ instructorId }: { instructorId: string }) {
  const { data: instructor, isLoading, isError, error } = useInstructor(instructorId);

  if (isLoading) {
    return <LoadingFallback message="პროფილი იტვირთება..." />;
  }

  if (isError || !instructor) {
    return (
      <p className="py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "ინსტრუქტორი ვერ მოიძებნა"}
      </p>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-primary/[0.04] via-background to-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.12),transparent_65%)]"
      />
      <div className="relative mx-auto w-full max-w-container px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 lg:py-10">
        <InstructorProfileDetail instructor={instructor} variant="public" />
      </div>
    </div>
  );
}
