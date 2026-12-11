import type { Metadata } from "next";

import { InstructorMyPackagePage } from "@/features/payments/components/instructor-my-package-page";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata("ჩემი პაკეტი");

export default function Page() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest">
      <InstructorMyPackagePage />
    </main>
  );
}
