import { getToolPartState } from "@cloudflare/ai-chat/react";

export type AssistantToolPartRef = {
  type: string;
  toolName?: string;
};

export function getAssistantToolPartId(
  part: AssistantToolPartRef,
): string | null {
  if (part.type === "dynamic-tool" && part.toolName) {
    return part.toolName;
  }
  if (part.type.startsWith("tool-")) {
    return part.type.slice("tool-".length);
  }
  return null;
}

/** Instant/local tools — no need to show a status row. */
export const SILENT_ASSISTANT_TOOLS = new Set([
  "conversation.courtesy",
  "platform.server_time",
]);

const RUNNING_LABELS_KA: Record<string, string> = {
  "instructor.search": "ვეძებ ინსტრუქტორებს",
  "instructor.get": "ვამოწმებ ინსტრუქტორის პროფილს",
  "exam.info": "ვამოწმებ გამოცდის ინფორმაციას",
  "knowledge.search": "ვეძებ პასუხს ცოდნის ბაზაში",
  "theory.overview": "ვამოწმებ თეორიის ბილეთებს",
  "theory.lookup": "ვეძებ თეორიის კითხვას",
  "user.profile": "ვამოწმებ შენს პროფილს",
  "booking.get": "ვამოწმებ ჯავშანს",
  "booking.create": "ვამუშავებ ჯავშნის მოთხოვნას",
  "booking.cancel": "ვამუშავებ გაუქმების მოთხოვნას",
};

export function assistantToolRunningLabel(toolId: string): string {
  return RUNNING_LABELS_KA[toolId] ?? "ვამუშავებ მოთხოვნას";
}

function isToolPartFinished(part: Parameters<typeof getToolPartState>[0]) {
  const raw = "state" in part ? (part as { state?: string }).state : undefined;
  if (raw === "output-available" || raw === "output-error") {
    return true;
  }
  const state = getToolPartState(
    part as Parameters<typeof getToolPartState>[0],
  );
  return (
    state === "complete" ||
    state === "error" ||
    state === "denied" ||
    state === "waiting-approval"
  );
}

export function isAssistantToolInProgress(
  part: Parameters<typeof getToolPartState>[0],
): boolean {
  const id = getAssistantToolPartId(part);
  if (!id || SILENT_ASSISTANT_TOOLS.has(id)) {
    return false;
  }
  return !isToolPartFinished(part);
}

export function shouldShowAssistantToolActivity(
  part: Parameters<typeof getToolPartState>[0],
): boolean {
  return isAssistantToolInProgress(part);
}