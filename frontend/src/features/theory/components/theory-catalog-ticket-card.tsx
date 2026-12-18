import Link from "next/link";
import { createElement, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Car,
  CircleParking,
  HeartPulse,
  MapPin,
  Moon,
  Play,
  Route,
  Signpost,
  TrafficCone,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PublicQuiz } from "@/features/quizzes/api/quizzes";
import { ticketStudyBlurb } from "@/features/theory/theory-catalog-copy";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import type { LicenseCategoryId } from "@/features/quizzes/license-category";
import { cn } from "@/lib/utils";

const TICKET_ICONS: LucideIcon[] = [
  TrafficCone,
  Signpost,
  Route,
  Car,
  Moon,
  HeartPulse,
  Wrench,
  MapPin,
  CircleParking,
];

function ticketIconNode(index: number, className: string): ReactNode {
  const Icon = TICKET_ICONS[index % TICKET_ICONS.length] ?? TrafficCone;
  return createElement(Icon, { className, "aria-hidden": true });
}

type TheoryCatalogTicketCardProps = {
  quiz: PublicQuiz;
  license: LicenseCategoryId;
  index: number;
  className?: string;
};

export function TheoryCatalogTicketCard({
  quiz,
  license,
  index,
  className,
}: TheoryCatalogTicketCardProps) {
  const studyHref = `${THEORY_BASE_PATH}/${quiz.slug}?license=${license}`;
  const testHref = `${THEORY_BASE_PATH}/${quiz.slug}/test?license=${license}`;
  const blurb =
    quiz.description?.trim() ||
    ticketStudyBlurb(quiz.title, quiz.questionCount);

  const progressWidth = Math.min(
    100,
    Math.max(8, Math.round((quiz.questionCount / 30) * 100)),
  );

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-xl border border-border/60 bg-card p-3 shadow-sm transition duration-200 hover:border-border hover:shadow-md sm:p-5",
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 sm:gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-light text-sky-brand sm:size-11">
            {ticketIconNode(index, "size-5 sm:size-6")}
          </div>
          <span className="rounded-full border border-border/50 bg-surface-low px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase sm:px-2.5 sm:py-1">
            ბილეთი №{quiz.slug}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <h2 className="text-[15px] leading-snug font-semibold tracking-tight break-words text-foreground sm:text-lg">
            {quiz.title}
          </h2>
          {blurb ? (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:mt-2">
              {blurb}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex shrink-0 flex-col gap-3 border-t border-surface-low pt-3 sm:mt-4 sm:gap-4 sm:pt-4">
        <div>
          <span className="mb-1.5 block text-xs text-muted-foreground tabular-nums">
            {quiz.questionCount} კითხვა · სწავლის რეჟიმი
          </span>
          <div className="h-2 overflow-hidden rounded-full bg-surface-low">
            <div
              className="h-full rounded-full bg-green-vibrant/80"
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:gap-2.5">
          <Button
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 border-primary/30 bg-card font-medium text-foreground shadow-none hover:border-primary/50 hover:bg-primary/5"
            nativeButton={false}
            render={<Link href={studyHref} />}
          >
            <BookOpen className="size-4 shrink-0 text-primary opacity-90" aria-hidden />
            სწავლა
          </Button>
          <Button
            size="sm"
            className="h-auto min-h-10 gap-1.5 bg-primary px-2.5 py-2 font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            nativeButton={false}
            render={<Link href={testHref} />}
          >
            <Play className="size-4 shrink-0 fill-current" aria-hidden />
            <span className="text-center text-[13px] leading-tight sm:text-sm">
              გამოცადე შენი თავი
            </span>
          </Button>
        </div>
      </div>
    </article>
  );
}