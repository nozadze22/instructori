import { Bus, Cog, Motorbike, Scooter, Tractor, Truck } from "lucide-react";

import type { GroupedExamVariantOption } from "@/features/quizzes/components/grouped-exam-variant-toggle";
import type { LicenseCategoryId } from "@/features/quizzes/license-category";

const MOTORCYCLE_EXAM_OPTIONS: GroupedExamVariantOption[] = [
  { id: "AM", label: "AM", detail: "20 კითხვა · მოპედი", Icon: Scooter },
  { id: "A", label: "A", detail: "30 კითხვა · მოტოციკლი", Icon: Motorbike },
];

const TRUCK_EXAM_OPTIONS: GroupedExamVariantOption[] = [
  { id: "C1", label: "C1", detail: "35 კითხვა · მსუბუქი სატვირთო", Icon: Truck },
  { id: "C", label: "C", detail: "40 კითხვა · სატვირთო", Icon: Truck },
];

const BUS_EXAM_OPTIONS: GroupedExamVariantOption[] = [
  { id: "D1", label: "D1", detail: "35 კითხვა · მინიბუსი", Icon: Bus },
  { id: "D", label: "D", detail: "40 კითხვა · ავტობუსი", Icon: Bus },
];

const TRACTOR_EXAM_OPTIONS: GroupedExamVariantOption[] = [
  { id: "S", label: "S", detail: "30 კითხვა · სავარსკვლავო", Icon: Cog },
  { id: "T", label: "T", detail: "30 კითხვა · ტრაქტორი", Icon: Tractor },
];

export function getGroupedExamToggleOptions(
  studyLicense: LicenseCategoryId,
): GroupedExamVariantOption[] | null {
  if (studyLicense === "A") return MOTORCYCLE_EXAM_OPTIONS;
  if (studyLicense === "C") return TRUCK_EXAM_OPTIONS;
  if (studyLicense === "D") return BUS_EXAM_OPTIONS;
  if (studyLicense === "T") return TRACTOR_EXAM_OPTIONS;
  return null;
}

export function groupedExamToggleAriaLabel(
  studyLicense: LicenseCategoryId,
): string {
  if (studyLicense === "A") return "გამოცდის ქვეკატეგორია (AM ან A)";
  if (studyLicense === "C") return "გამოცდის ქვეკატეგორია (C1 ან C)";
  if (studyLicense === "D") return "გამოცდის ქვეკატეგორია (D1 ან D)";
  if (studyLicense === "T") return "გამოცდის ქვეკატეგორია (S ან T)";
  return "გამოცდის ქვეკატეგორია";
}