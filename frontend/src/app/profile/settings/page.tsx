import type { Metadata } from "next";

import { AccountSettingsPage } from "@/features/profile/components/account-settings-page";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata("ანგარიშის მართვა");

export default function ProfileSettingsRoute() {
  return <AccountSettingsPage />;
}