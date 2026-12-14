import type { Metadata } from "next";
import { Suspense } from "react";

import { InstructorSupportPage } from "@/features/support/components/instructor-support-page";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata("მხარდაჭერა");

export default function SupportPage() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest">
      <Suspense fallback={<SupportSkeleton />}>
        <InstructorSupportPage />
      </Suspense>
    </main>
  );
}

function SupportSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-0.5 py-12 md:px-6">
      <div className="h-8 w-48 rounded-lg bg-muted" />
      <div className="mt-4 h-4 w-full max-w-xl rounded bg-muted" />
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-muted/40" />
        <div className="h-96 rounded-2xl bg-muted/40" />
      </div>
    </div>
  );
}