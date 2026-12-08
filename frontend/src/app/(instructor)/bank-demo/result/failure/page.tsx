import type { Metadata } from "next";

import { BankDemoResultGate } from "@/features/bank-demo/components/bank-demo-result-gate";
import { BankDemoResultPage } from "@/features/bank-demo/components/bank-demo-result-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "დემო გადახდა უარყოფილია",
  path: "/bank-demo/result/failure",
  description: "ბანკის დემო გადახდის შედეგი",
});

type PageProps = {
  searchParams: Promise<{ sessionId?: string }>;
};

export default async function Page({ searchParams }: PageProps) {
  const { sessionId } = await searchParams;
  return (
    <BankDemoResultGate>
      <BankDemoResultPage variant="failure" sessionId={sessionId} />
    </BankDemoResultGate>
  );
}