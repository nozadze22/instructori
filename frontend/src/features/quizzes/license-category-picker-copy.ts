import type { LicenseCategoryId } from "@/features/quizzes/license-category";

/** პიკერზე: კოდი (B, T…) + ქართული ახსნა. */
export function licenseCategoryPickerDisplay(id: LicenseCategoryId): {
  code: string;
  subtitle: string;
} {
  switch (id) {
    case "B":
      return { code: "B", subtitle: "მსუბუქი" };
    case "A":
      return { code: "A", subtitle: "მოტო" };
    case "C":
      return { code: "C", subtitle: "სატვირთო" };
    case "D":
      return { code: "D", subtitle: "ავტობუსი" };
    case "T":
      return { code: "T", subtitle: "ტრაქტორი" };
    case "TRAM":
      return { code: "TRAM", subtitle: "ტრამვაი" };
    case "MIL":
      return { code: "B+C1", subtitle: "სამხედრო" };
    default:
      return { code: id, subtitle: "" };
  }
}