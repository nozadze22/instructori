import type { Metadata } from "next";

import { BankDemoPackagesPage } from "@/features/bank-demo/components/bank-demo-packages-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ბანკის დემო — პაკეტები",
  path: "/bank-demo/packages",
  description: "ვიზუალური გადახდის დემო Instructorebi-ზე",
});

export default function Page() {
  return <BankDemoPackagesPage />;
}