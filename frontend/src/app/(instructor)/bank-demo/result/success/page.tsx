import type { Metadata } from "next";

import { BankDemoResultGate } from "@/features/bank-demo/components/bank-demo-result-gate";
import { BankDemoResultPage } from "@/features/bank-demo/components/bank-demo-result-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "წარმატებული დემო გადახდა",
  path: "/bank-demo/result/success",
  description: "ბანკის დემო გადახდის შედეგი",
});

type PageProps = {
  searchParams: Promise<{ sessionId?: string }>;
};

export default async function Page({ searchParams }: PageProps) {
  const { sessionId } = await searchParams;
  return (
    <BankDemoResultGate>
      <BankDemoResultPage variant="success" sessionId={sessionId} />
    </BankDemoResultGate>
  );
}