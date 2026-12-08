import type { Metadata } from "next";

import { BankDemoCheckoutPage } from "@/features/bank-demo/components/bank-demo-checkout-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ბანკის დემო — გადახდა",
  path: "/bank-demo/checkout",
  description: "დემო გადახდის დადასტურება",
});

type PageProps = {
  params: Promise<{ sessionId: string }>;
};

export default async function Page({ params }: PageProps) {
  const { sessionId } = await params;
  return <BankDemoCheckoutPage sessionId={sessionId} />;
}