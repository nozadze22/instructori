import type { Metadata } from "next";

import { BankDemoPaymentPage } from "@/features/bank-demo/components/bank-demo-payment-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "სატესტო გადახდა",
  path: "/bank-demo/pay",
  description: "ბანკის გადახდის დემო ინტერფეისი",
});

type PageProps = {
  params: Promise<{ sessionId: string }>;
};

export default async function Page({ params }: PageProps) {
  const { sessionId } = await params;
  return <BankDemoPaymentPage sessionId={sessionId} />;
}