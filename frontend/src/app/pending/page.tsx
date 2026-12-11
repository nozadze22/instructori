import type { Metadata } from "next";

import { PendingAccessScreen } from "@/features/auth/pending/components/pending-access-screen";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "პაკეტის არჩევა",
  "ინსტრუქტორის ანგარიში შექმნილია — სრული წვდომისთვის აირჩიეთ პაკეტი და დაასრულეთ გადახდა.",
);

export default function PendingAccessPage() {
  return <PendingAccessScreen />;
}