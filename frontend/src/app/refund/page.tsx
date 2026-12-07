import type { Metadata } from "next";

import { LegalDocumentShell } from "@/features/legal/components/legal-document-shell";
import { REFUND_SECTIONS } from "@/features/legal/content/refund-sections";
import { APP_BRAND_NAME } from "@/lib/site-config";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "შეკვეთის გაუქმება და თანხის დაბრუნება",
  path: "/refund",
  description: `${APP_BRAND_NAME} — გამოწერის გაუქმება, თანხის დაბრუნების პირობები და პროცედურა.`,
});

export default function RefundPolicyPage() {
  return (
    <LegalDocumentShell
      title="შეკვეთის გაუქმებისა და თანხის დაბრუნების პოლიტიკა"
      titleEn="Refund & Cancellation Policy"
      sections={REFUND_SECTIONS}
      relatedLinks={[
        { href: "/terms", label: "მომსახურების წესები და პირობები" },
        { href: "/privacy", label: "კონფიდენციალურობის პოლიტიკა" },
      ]}
    />
  );
}