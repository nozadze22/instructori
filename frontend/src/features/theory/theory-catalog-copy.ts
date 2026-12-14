import type { LicenseCategoryId } from "@/features/quizzes/license-category";

export const THEORY_CATALOG_ASIDE = {
  category: {
    title: "როგორ ავირჩიოთ კატეგორია",
    items: [
      "კატეგორია უნდა ემთხვეოდეს იმ მოწმობას, რომელზეც ემზადები.",
      "B და B1 იზიარებენ ერთსა და იმავე თეორიის ბანკს.",
      "ჯერ აირჩიე კატეგორია, შემდეგ გახსენი ბანკი ან კონკრეტული თემა.",
    ],
  },
  bank: {
    title: "კითხვების ბანკი",
    items: [
      "ყველა კითხვა ერთ გვერდზე — თემები მარცხნივ, გვერდები ზემოთ.",
      "შეგიძლია ძებნა ID-ით ან შემთხვევითი რეჟიმი.",
      "სწავლაში სწორი პასუხი ყოველთვის ჩანს — უფასოა.",
    ],
  },
  tickets: {
    title: "ბილეთების კატალოგი",
    items: [
      "თითო ბილეთი არის თემა — დაახლოებით თვეში იგივე კითხვების ჯგუფი.",
      "„სწავლა“ გიხსნის ამ თემის კითხვებს ბილეთის რეჟიმში.",
      "გამოცდის სიმულაცია ქვემოთ — შემთხვევითი 30 კითხვა.",
    ],
  },
} as const;

const LICENSE_HINTS: Partial<
  Record<LicenseCategoryId, { summary: string; examNote: string }>
> = {
  B: {
    summary: "მსუბუქი ავტომობილი და B1 — ყველაზე ხშირი არჩევანი საქართველოში.",
    examNote: "გამოცდა: 30 კითხვა, მაქს. 3 შეცდომა.",
  },
  A: {
    summary: "მოტოციკლი / A1 — ცალკე ბანკი და გამოცდის წესები.",
    examNote: "აირჩიე A, როცა მოტოციკლის მოწმობაზე ემზადები.",
  },
  AM: {
    summary: "მოპედი და მსუბუქი ოთხბორბლიანი — ცალკე კატეგორია.",
    examNote: "მალე დაემატება სრული ბანკი.",
  },
};

export function licenseHint(id: LicenseCategoryId) {
  return (
    LICENSE_HINTS[id] ?? {
      summary: "ამ კატეგორიის ბანკი მოირგება ოფიციალურ სტანდარტს.",
      examNote: "გამოცდის პარამეტრები კატეგორიის მიხედვით იცვლება.",
    }
  );
}

export function ticketStudyBlurb(title: string, questionCount: number) {
  const clean = title.replace(/^\d+\.\s*/, "").trim() || title;
  return `თემა: „${clean}“. დაახლოებით ${questionCount} კითხვა — სწავლაში ყველა სწორი პასუხი ხილულია.`;
}