import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TheoryQuestionNavBarProps = {
  onPrevious: () => void;
  onNext?: () => void;
  onFinish?: () => void;
  previousDisabled: boolean;
  showNext: boolean;
  nextLabel?: string;
  finishLabel?: string;
  className?: string;
};

export function TheoryQuestionNavBar({
  onPrevious,
  onNext,
  onFinish,
  previousDisabled,
  showNext,
  nextLabel = "შემდეგი კითხვა",
  finishLabel = "დასრულება",
  className,
}: TheoryQuestionNavBarProps) {
  const hasFinish = Boolean(onFinish);

  return (
    <nav
      aria-label="კითხვებზე ნავიგაცია"
      className={cn(
        "rounded-2xl border border-primary/25 bg-card p-2.5 shadow-[0_10px_40px_-14px_color-mix(in_oklch,var(--primary)_35%,transparent)] sm:p-3",
        className,
      )}
    >
      <div className="flex flex-col gap-2 sm:gap-3">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className={cn(
              "h-11 min-h-11 min-w-0 rounded-xl border-primary/45 bg-primary/[0.07] px-2 text-sm font-semibold text-primary shadow-sm",
              "hover:border-primary/60 hover:bg-primary/10",
              "disabled:border-border/60 disabled:bg-muted/40 disabled:text-muted-foreground disabled:opacity-100",
              "sm:h-12 sm:flex-1 sm:px-4 sm:text-base",
            )}
            disabled={previousDisabled}
            onClick={onPrevious}
          >
            <ChevronLeft className="size-4 shrink-0 sm:size-5" aria-hidden />
            <span className="truncate">წინა</span>
          </Button>
          {showNext ? (
            <Button
              type="button"
              size="lg"
              className="h-11 min-h-11 min-w-0 rounded-xl bg-primary px-2 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90 sm:h-12 sm:min-w-0 sm:flex-[1.15] sm:px-4 sm:text-base"
              onClick={onNext}
            >
              <span className="min-w-0 truncate leading-tight">{nextLabel}</span>
              <ChevronRight className="size-4 shrink-0 sm:size-5" aria-hidden />
            </Button>
          ) : hasFinish ? (
            <Button
              type="button"
              size="lg"
              className="h-11 min-h-11 min-w-0 rounded-xl bg-secondary px-2 text-sm font-semibold text-secondary-foreground shadow-md shadow-secondary/25 hover:bg-secondary/90 sm:h-12 sm:flex-[1.15] sm:px-4 sm:text-base"
              onClick={onFinish}
            >
              <span className="truncate">{finishLabel}</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              className="h-11 min-h-11 min-w-0 rounded-xl bg-primary px-2 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90 sm:h-12 sm:px-4 sm:text-base"
              disabled
            >
              <span className="truncate">შემდეგი</span>
            </Button>
          )}
        </div>
        {hasFinish && showNext ? (
          <Button
            type="button"
            size="lg"
            className="h-11 min-h-11 w-full rounded-xl bg-secondary px-3 text-sm font-semibold text-secondary-foreground shadow-md shadow-secondary/20 hover:bg-secondary/90 sm:h-12 sm:text-base"
            onClick={onFinish}
          >
            {finishLabel}
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
