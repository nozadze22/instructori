import type { Metadata } from "next";

import { LegalDocumentShell } from "@/features/legal/components/legal-document-shell";
import { TERMS_SECTIONS } from "@/features/legal/content/terms-sections";
import { APP_BRAND_NAME } from "@/lib/site-config";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "მომსახურების წესები და პირობები",
  path: "/terms",
  description: `${APP_BRAND_NAME} (Instructorebi) — მომსახურების წესები და პირობები, გადახდები და გამოწერა.`,
});

export default function TermsPage() {
  return (
    <LegalDocumentShell
      title="მომსახურების წესები და პირობები"
      titleEn="Terms & Conditions"
      sections={TERMS_SECTIONS}
      backHref="/register"
      backLabel="რეგისტრაციაზე დაბრუნება"
      relatedLinks={[
        { href: "/privacy", label: "კონფიდენციალურობის პოლიტიკა" },
        { href: "/refund", label: "გაუქმება და თანხის დაბრუნება" },
      ]}
    />
  );
}