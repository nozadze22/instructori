import type { Metadata } from "next";

import { LegalDocumentShell } from "@/features/legal/components/legal-document-shell";
import { PRIVACY_SECTIONS } from "@/features/legal/content/privacy-sections";
import { APP_BRAND_NAME } from "@/lib/site-config";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "კონფიდენციალურობის პოლიტიკა",
  path: "/privacy",
  description: `${APP_BRAND_NAME} (Instructorebi) — კონფიდენციალურობის პოლიტიკა, მონაცემების დამუშავება და თქვენი უფლებები.`,
});

export default function PrivacyPage() {
  return (
    <LegalDocumentShell
      title="კონფიდენციალურობის პოლიტიკა"
      titleEn="Privacy Policy"
      sections={PRIVACY_SECTIONS}
      relatedLinks={[
        { href: "/terms", label: "მომსახურების წესები და პირობები" },
        { href: "/refund", label: "გაუქმება და თანხის დაბრუნება" },
      ]}
    />
  );
}
