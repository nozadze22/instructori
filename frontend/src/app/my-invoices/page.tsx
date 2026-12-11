import type { Metadata } from "next";

import { InstructorInvoicesPage } from "@/features/payments/components/instructor-invoices-page";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata("ინვოისები");

export default function Page() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest">
      <InstructorInvoicesPage />
    </main>
  );
}