import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/features/auth/password-reset/components/forgot-password-form";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "პაროლის აღდგენა",
  path: "/forgot-password",
  description:
    "დაგავიწყდა პაროლი? მიუთითე ელფოსტა და მიიღე აღდგენის ბმული Instructorebi ანგარიშისთვის.",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}