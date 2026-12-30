"use client";

import { Bot, MessageSquare, Sparkles } from "lucide-react";

import { Loading } from "@/components/shared/loading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ASSISTANT_DISPLAY } from "@/features/ai-assistant/lib/assistant-meta";
import { cn } from "@/lib/utils";

type AssistantChatLoadingShellProps = {
  message?: string;
  submessage?: string;
  className?: string;
  fill?: boolean;
};

export function AssistantChatLoadingShell({
  message = "ასისტენტი მზადდება…",
  submessage = "საუბრის ჩართვა და კავშირი",
  className,
  fill = false,
}: AssistantChatLoadingShellProps) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full min-w-0 flex-col gap-3",
        fill ? "h-full min-h-0 max-w-none gap-0" : "max-w-3xl",
        className,
      )}
      aria-busy="true"
      aria-live="polite"
    >
      <Card
        className={cn(
          "flex min-w-0 max-w-full flex-col gap-0 overflow-hidden border-border/70 bg-surface py-0 shadow-none",
          fill
            ? "h-full min-h-0 flex-1 rounded-none border-0"
            : "max-h-[min(72vh,40rem)] min-h-[min(60vh,32rem)] rounded-[1.75rem]",
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-2xl ring-1 ring-primary/15">
              <Bot className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 space-y-1.5">
              <p className="truncate text-sm font-semibold">
                {ASSISTANT_DISPLAY.name}
              </p>
              <Skeleton className="h-3 w-36 max-w-full rounded-md" />
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-500/25 dark:text-amber-200">
            <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
            იტვირთება…
          </span>
        </header>

        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden px-3 py-4 sm:px-5">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            aria-hidden
          >
            <div className="from-primary/8 absolute top-1/4 left-1/2 size-64 -translate-x-1/2 rounded-full bg-linear-to-b to-transparent blur-3xl" />
          </div>
          <div className="relative mx-auto flex min-h-full max-w-md flex-col items-center justify-center py-8 text-center">
            <div className="relative">
              <div
                className="absolute inset-0 animate-pulse rounded-3xl bg-primary/15 blur-xl"
                aria-hidden
              />
              <div className="relative flex size-16 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
                <Sparkles className="size-8" aria-hidden />
              </div>
            </div>
            <div className="mt-6">
              <Loading size={40} aria-label={message} />
            </div>
            <p className="mt-5 text-sm font-semibold text-foreground">
              {message}
            </p>
            <p className="text-muted-foreground mt-1.5 max-w-xs text-xs leading-relaxed">
              {submessage}
            </p>
            <div className="mt-8 flex w-full flex-col gap-2 px-2">
              <Skeleton className="mx-auto h-8 w-[88%] rounded-full" />
              <Skeleton className="mx-auto h-8 w-[72%] rounded-full" />
              <Skeleton className="mx-auto h-8 w-[80%] rounded-full" />
            </div>
          </div>
        </div>

        <footer
          className={cn(
            "shrink-0 border-t border-border/50 bg-surface",
            "px-3 pt-3 sm:px-5 sm:pt-4",
            "pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-4",
          )}
        >
          <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[1.35rem] border border-border bg-surface p-1.5 shadow-[0_8px_28px_-18px_rgba(15,23,42,0.35)]">
            <div className="flex min-h-11 flex-1 items-center gap-2.5 pl-3">
              <MessageSquare
                className="hidden size-4 shrink-0 text-primary/70 sm:block"
                aria-hidden
              />
              <Skeleton className="h-5 flex-1 rounded-md" />
            </div>
            <Skeleton className="mb-0.5 size-11 shrink-0 rounded-full" />
          </div>
        </footer>
      </Card>
    </div>
  );
}