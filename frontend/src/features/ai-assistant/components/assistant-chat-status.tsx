"use client";

import {
  BookOpen,
  CalendarClock,
  GraduationCap,
  Loader2,
  Search,
  UserRound,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { isToolUIPart } from "ai";
import type { UIMessage } from "ai";

import {
  assistantToolRunningLabel,
  getAssistantToolPartId,
  shouldShowAssistantToolActivity,
} from "@/features/ai-assistant/lib/assistant-tool-labels";
import { cn } from "@/lib/utils";

const TOOL_ICONS: Record<string, LucideIcon> = {
  "instructor.search": Search,
  "instructor.get": UserRound,
  "exam.info": GraduationCap,
  "knowledge.search": BookOpen,
  "user.profile": UserRound,
  "booking.get": CalendarClock,
  "booking.create": CalendarClock,
  "booking.cancel": CalendarClock,
};

export function activeAssistantToolParts(parts: UIMessage["parts"] | undefined) {
  if (!parts) {
    return [];
  }
  return parts.filter(isToolUIPart).filter(shouldShowAssistantToolActivity);
}

function ThinkingDots() {
  return (
    <span className="flex gap-1" aria-hidden>
      <span className="size-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:0ms]" />
      <span className="size-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:150ms]" />
      <span className="size-1.5 animate-bounce rounded-full bg-primary/80 [animation-delay:300ms]" />
    </span>
  );
}

/** Generic thinking or active tool labels (footer or inline beside avatar). */
export function AssistantChatStatusRow({
  parts,
  preparingText = false,
  className,
  alignWithAvatar = false,
}: {
  parts?: UIMessage["parts"];
  preparingText?: boolean;
  className?: string;
  /** When true, omit left offset — parent already aligns with bot avatar. */
  alignWithAvatar?: boolean;
}) {
  const active = activeAssistantToolParts(parts);
  const offset = alignWithAvatar ? "" : "sm:pl-9";

  if (active.length === 0) {
    return (
      <div className={cn("flex w-full justify-start", offset, className)}>
        <div className={statusShellClass} role="status" aria-live="polite">
          <ThinkingDots />
          <span>
            {preparingText ? "ასისტენტი წერს პასუხს…" : "ასისტენტი ფიქრობს…"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full flex-col items-start gap-1.5",
        offset,
        className,
      )}
    >
      {active.map((part, index) => {
        const toolId = getAssistantToolPartId(part) ?? "unknown";
        const Icon = TOOL_ICONS[toolId] ?? Wrench;
        const label = assistantToolRunningLabel(toolId);

        return (
          <div
            key={`${toolId}-${index}`}
            className={statusShellClass}
            role="status"
            aria-live="polite"
          >
            <span className="bg-primary/12 text-primary flex size-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-primary/15">
              <Icon className="size-3.5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-foreground/90">
              {label}…
            </span>
            <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
          </div>
        );
      })}
    </div>
  );
}

const statusShellClass = cn(
  "flex w-full max-w-md min-w-0 items-center gap-2.5",
  "rounded-2xl bg-surface-container-high px-3.5 py-2.5",
  "text-[13px] text-muted-foreground ring-1 ring-border/80",
);