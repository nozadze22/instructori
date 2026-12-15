"use client";

import { CircleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type TheoryQuestionExplanationButtonProps = {
  explanation: string;
  className?: string;
};

function formatExplanationBody(raw: string) {
  return raw
    .trim()
    .replace(/^განმარტება\s*:\s*/i, "")
    .trim();
}

export function TheoryQuestionExplanationButton({
  explanation,
  className,
}: TheoryQuestionExplanationButtonProps) {
  const text = formatExplanationBody(explanation);
  if (!text) return null;

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              "size-11 rounded-full border-amber-500/50 bg-gradient-to-br from-amber-500/20 to-amber-500/5 text-amber-800 shadow-sm ring-1 ring-amber-500/20 transition hover:scale-[1.03] hover:border-amber-500/70 hover:bg-amber-500/25 hover:shadow-md dark:text-amber-100",
              className,
            )}
            aria-label="განმარტების ნახვა"
          />
        }
      >
        <CircleAlert className="size-5" aria-hidden />
      </DialogTrigger>
      <DialogContent
        showCloseButton
        className="gap-0 overflow-hidden rounded-2xl border border-amber-500/20 bg-card p-0 shadow-2xl ring-1 ring-amber-500/10 sm:max-w-xl"
        overlayClassName="bg-slate-900/55 supports-backdrop-filter:backdrop-blur-md"
      >
        <header className="flex items-start gap-4 bg-gradient-to-br from-amber-500/[0.14] via-amber-500/[0.06] to-transparent px-6 pt-6 pr-12 pb-5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/30 to-amber-600/15 text-amber-800 shadow-inner ring-1 ring-amber-500/25 dark:text-amber-100">
            <CircleAlert className="size-6" strokeWidth={2.25} aria-hidden />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
              განმარტება
            </DialogTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              რატომ არის ეს პასუხი სწორი
            </p>
          </div>
        </header>

        <div className="explanation-scrollbar max-h-[min(58vh,22rem)] overflow-y-auto overscroll-contain border-y border-border/50 bg-gradient-to-b from-background to-muted/15 px-6 py-5 [scrollbar-gutter:stable]">
          <p className="pr-1 text-[15px] leading-[1.7] tracking-[0.01em] text-foreground/95">
            {text}
          </p>
        </div>

        <div className="bg-muted/25 px-6 py-4">
          <DialogClose
            render={
              <Button
                type="button"
                className="h-11 w-full rounded-xl bg-secondary text-base font-semibold text-secondary-foreground shadow-sm hover:bg-secondary/90"
              />
            }
          >
            გასაგებია
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}