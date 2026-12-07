import type { Metadata } from "next";
import { About } from "@/features/about/components/about";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ჩვენს შესახებ",
  path: "/about",
  description:
    "Instructorebi (ინსტრუქტორები) — ონლაინ პლატფორმა მართვის გამოცდის მომზადებისთვის: საგამოცდო მარშრუტები, ინსტრუქტორების კატალოგი, ჩატი, ვიქტორინები და ტექნიკური მხარდაჭერა საქართველოში.",
  keywords: [
    "ჩვენს შესახებ instructorebi",
    "მართვის სიმულაცია",
    "პროდუქტის აღწერა",
    "მომსახურების აღწერა",
  ],
});

export default function AboutPage() {
  return <About />;
}