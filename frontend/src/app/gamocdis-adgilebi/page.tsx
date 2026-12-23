import type { Metadata } from "next";

import { ExamSlotsPage } from "@/features/exam-slots/components/exam-slots-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "გამოცდის თავისუფალი ადგილები",
  path: "/gamocdis-adgilebi",
  description:
    "ქალაქის პრაქტიკული გამოცდის თავისუფალი თარიღები და დროები — Instructorebi. ჯავშანი ოფიციალურ საიტზე.",
  keywords: [
    "გამოცდის ჯავშანი",
    "თავისუფალი ადგილები",
    "ქალაქის გამოცდა",
    "sa.gov.ge გამოცდა",
  ],
});

export default function ExamSlotsRoutePage() {
  return <ExamSlotsPage />;
}
