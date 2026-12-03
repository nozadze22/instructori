import type { Metadata } from "next";

import { SarchveviPage } from "@/features/sarchvevi/components/sarchvevi-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "სარჩევი",
  path: "/sarchvevi",
  description:
    "საგამოცდო სარჩევი — ვიდეო და პრაქტიკული გამოცდის ვიქტორინა Instructorebi-ზე.",
  keywords: ["სარჩევი", "ვიქტორინა", "პრაქტიკული გამოცდა"],
});

export default function Page() {
  return <SarchveviPage />;
}