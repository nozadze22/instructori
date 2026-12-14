import type { Metadata } from "next";

import { AdminSupportInboxPage } from "@/features/admin/components/admin-support-inbox-page";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata("მხარდაჭერა");

export default function AdminSupportPage() {
  return <AdminSupportInboxPage />;
}