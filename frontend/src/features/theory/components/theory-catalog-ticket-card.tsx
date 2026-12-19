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

/** რბილი „აურა“ თითო ბილეთზე — არა მკვეთრი ზოლები. */
const CARD_AURA = [
  "from-sky-400/20 via-transparent to-primary/5",
  "from-violet-400/15 via-transparent to-sky-400/8",
  "from-emerald-400/18 via-transparent to-sky-300/6",
  "from-amber-300/20 via-transparent to-sky-400/6",
] as const;

const ICON_SHELL = [
  "bg-sky-500/10 text-sky-brand ring-sky-500/15",
  "bg-violet-500/10 text-violet-600 ring-violet-500/15 dark:text-violet-300",
  "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15 dark:text-emerald-400",
  "bg-amber-500/10 text-amber-700 ring-amber-500/15 dark:text-amber-300",
] as const;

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

  const tone = index % CARD_AURA.length;
  const progressWidth = Math.min(
    100,
    Math.max(14, Math.round((quiz.questionCount / 30) * 100)),
  );

  return (
    <article
      className={cn(
        "group relative flex h-full min-h-[19.5rem] flex-col overflow-hidden rounded-[1.35rem] sm:min-h-[20.5rem] sm:rounded-[1.65rem]",
        "border border-white/60 bg-linear-to-br from-white/95 via-card to-sky-500/[0.04]",
        "shadow-[0_8px_32px_rgb(15_23_42_/_5%),0_1px_0_rgb(255_255_255_/_80%)_inset]",
        "transition duration-500 ease-out",
        "hover:-translate-y-0.5 hover:border-sky-500/20 hover:shadow-[0_24px_56px_rgb(2_132_199_/_12%)]",
        "dark:border-white/10 dark:from-card/90 dark:via-card dark:to-sky-950/30 dark:shadow-none",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-linear-to-br opacity-70 transition-opacity duration-500 group-hover:opacity-100",
          CARD_AURA[tone],
        )}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-20 -bottom-24 size-56 rounded-full bg-primary/6 blur-3xl transition-all duration-700 group-hover:bg-primary/12 group-hover:blur-[4rem]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        aria-hidden
        style={{
          background:
            "linear-gradient(105deg, transparent 40%, rgb(255 255 255 / 0.35) 50%, transparent 60%)",
        }}
      />

      <div className="relative flex min-h-0 flex-1 flex-col gap-4 p-5 sm:gap-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1 backdrop-blur-sm transition-transform duration-500 group-hover:scale-105 sm:size-[3.25rem]",
              ICON_SHELL[tone],
            )}
          >
            {ticketIconNode(index, "size-6 opacity-90")}
          </div>
          <span className="rounded-2xl bg-white/70 px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground tabular-nums shadow-sm ring-1 ring-black/[0.04] backdrop-blur-sm dark:bg-white/5 dark:ring-white/10">
            №{quiz.slug}
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col space-y-3">
          <h2 className="line-clamp-2 text-[1.05rem] leading-[1.45] font-semibold tracking-tight text-foreground sm:text-lg sm:leading-snug">
            {quiz.title}
          </h2>
          {blurb ? (
            <p className="line-clamp-3 text-sm leading-[1.65] text-muted-foreground/90">
              {blurb}
            </p>
          ) : null}
        </div>

        <p className="text-xs font-medium text-muted-foreground/80">
          <span className="tabular-nums text-foreground/75">
            {quiz.questionCount}
          </span>{" "}
          კითხვა · სწავლის რეჟიმი
        </p>
      </div>

      <div className="relative mt-auto space-y-4 border-t border-white/50 bg-white/40 px-5 py-5 backdrop-blur-md sm:px-6 dark:border-white/5 dark:bg-black/10">
        <div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-linear-to-r from-emerald-400/80 via-primary/90 to-sky-400/80 shadow-[0_0_12px_rgb(2_132_199_/_25%)] transition-[width] duration-700 ease-out"
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            className="h-11 gap-2 rounded-2xl border-white/80 bg-white/80 font-medium shadow-sm backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-white hover:shadow-md dark:border-white/15 dark:bg-white/5"
            nativeButton={false}
            render={<Link href={studyHref} />}
          >
            <BookOpen className="size-4 shrink-0 text-primary/90" aria-hidden />
            სწავლა
          </Button>
          <Button
            size="sm"
            className="h-11 gap-2 rounded-2xl bg-primary/95 font-medium text-primary-foreground shadow-[0_8px_24px_rgb(2_132_199_/_28%)] transition-all hover:bg-primary hover:shadow-[0_12px_28px_rgb(2_132_199_/_35%)]"
            nativeButton={false}
            render={<Link href={testHref} />}
          >
            <Play className="size-4 shrink-0 fill-current opacity-95" aria-hidden />
            <span className="truncate">გამოცადე თავი</span>
          </Button>
        </div>
      </div>
    </article>
  );
}