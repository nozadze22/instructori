"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LicenseCategoryIcon } from "@/features/quizzes/components/license-category-icon";
import {
  isLicenseCategorySelectable,
  licenseCategoryIconId,
  normalizeStudyLicense,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { licenseCategoryPickerDisplay } from "@/features/quizzes/license-category-picker-copy";
import { cn } from "@/lib/utils";

export type LicenseCategoryOption = {
  id: LicenseCategoryId;
  label: string;
  shortLabel: string;
  enabled: boolean;
  questionCount?: number;
};

type LicenseCategoryPickerProps = {
  categories: LicenseCategoryOption[];
  value: LicenseCategoryId;
  onChange: (next: LicenseCategoryId) => void;
  className?: string;
};

export function LicenseCategoryPicker({
  categories,
  value,
  onChange,
  className,
}: LicenseCategoryPickerProps) {
  return (
    <div
      aria-label="მართვის მოწმობის კატეგორია"
      className={cn("relative w-full min-w-0 max-w-full", className)}
      role="tablist"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-linear-to-r from-background via-background/80 to-transparent sm:hidden"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-5 bg-linear-to-l from-background via-background/80 to-transparent sm:hidden"
      />
      <div className="chip-row-scroll flex w-full min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain scroll-px-0.5 pb-2 [-webkit-overflow-scrolling:touch] sm:flex-wrap sm:overflow-visible sm:snap-none sm:scroll-px-0 sm:pb-0">
        {categories.map((category) => {
          const studyId = normalizeStudyLicense(category.id);
          const selected = studyId === normalizeStudyLicense(value);
          const selectable = isLicenseCategorySelectable(category);
          const iconId = licenseCategoryIconId(category.id);
          const display = licenseCategoryPickerDisplay(category.id);
          return (
            <Tooltip key={category.id}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    disabled={!selectable}
                    onClick={() => onChange(studyId)}
                    className={cn(
                      "flex h-[4.5rem] w-[5.75rem] shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2 text-center transition duration-200 sm:h-auto sm:w-auto sm:min-w-[5rem] sm:max-w-none sm:snap-normal sm:px-3 sm:py-2.5",
                      selected &&
                        "bg-primary-container text-on-primary-container shadow-sm ring-1 ring-primary/25",
                      !selected &&
                        selectable &&
                        "border border-border/70 bg-card text-muted-foreground hover:border-primary/35 hover:bg-primary/5 hover:text-foreground",
                      !selectable &&
                        "cursor-not-allowed border border-dashed border-border/50 bg-muted/20 text-muted-foreground/55",
                    )}
                  >
                    <LicenseCategoryIcon
                      id={iconId}
                      className={cn(
                        "size-3.5 sm:size-4",
                        selected && "text-on-primary-container",
                        !selected && selectable && "text-primary/80",
                        !selectable && "opacity-50",
                      )}
                    />
                    <span className="text-[11px] font-bold leading-none tracking-wide">
                      {display.code}
                    </span>
                    {display.subtitle ? (
                      <span className="w-full text-pretty px-0.5 text-[10px] font-medium leading-snug text-current/90 sm:text-[11px]">
                        {display.subtitle}
                      </span>
                    ) : null}
                    <span className="sr-only">
                      {category.label || `${display.code} ${display.subtitle}`}
                    </span>
                  </button>
                }
              />
              <TooltipContent side="bottom" className="max-w-xs text-xs">
                {selectable
                  ? `${display.subtitle || category.label || display.code}${
                      display.subtitle && display.code !== display.subtitle
                        ? ` (${display.code})`
                        : ""
                    }${
                      category.questionCount != null
                        ? ` — ${category.questionCount} კითხვა`
                        : ""
                    }`
                  : "მალე დაემატება სრული კატალოგი"}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
