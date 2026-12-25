"use client";

import dynamic from "next/dynamic";
import { LoadingCenter } from "@/components/shared/loading";

const AiAssistantPage = dynamic(
  () =>
    import("@/features/ai-assistant/components/ai-assistant-page").then(
      (mod) => mod.AiAssistantPage,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingCenter />
      </div>
    ),
  },
);

export function AiAssistantClient() {
  return <AiAssistantPage />;
}