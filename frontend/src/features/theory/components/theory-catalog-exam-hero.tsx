import type { ReactNode } from "react";
import { Clock, Play, RotateCcw, Timer } from "lucide-react";

import { LoadingRow } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { TheoryCatalogReadinessRing } from "@/features/theory/components/theory-catalog-readiness-ring";
import { cn } from "@/lib/utils";

type TheoryCatalogExamHeroProps = {
  examQuestions: number;
  examMaxErrors: number;
  examMinutes: number;
  licenseLabel: string;
  questionCount: number;
  ticketCount: number;
  readinessPercent: number;
  statsPending: boolean;
  canStart: boolean;
  inProgress: boolean;
  continuing: boolean;
  restarting: boolean;
  starting: boolean;
  onContinue: () => void;
  onRestart: () => void;
  onStart: () => void;
  /** მაგ. AM / A გადამრთველი მოტო ჯგუფისთვის */
  examTypeControl?: ReactNode;
  className?: string;
};

export function TheoryCatalogExamHero({
  examQuestions,
  examMaxErrors,
  examMinutes,
  licenseLabel,
  questionCount,
  ticketCount,
  readinessPercent,
  statsPending,
  canStart,
  inProgress,
  continuing,
  restarting,
  starting,
  onContinue,
  onRestart,
  onStart,
  examTypeControl,
  className,
}: TheoryCatalogExamHeroProps) {
  return (
    <section
      id="exam"
      aria-labelledby="theory-exam-hero-heading"
      className={cn(
        "relative w-full min-w-0 max-w-full scroll-mt-24 overflow-hidden rounded-2xl border border-sky-500/20 bg-gradient-to-br from-sky-500/[0.12] via-card to-card p-4 shadow-[0_20px_48px_-28px_rgba(2,132,199,0.35)] sm:p-6 md:p-8",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -top-24 right-0 size-64 rounded-full bg-sky-400/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-28 left-8 size-72 rounded-full bg-green-vibrant/8 blur-3xl"
        aria-hidden
      />

      <div className="relative grid min-w-0 gap-5 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4 lg:col-span-7">
          <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-sky-brand uppercase">
            <Timer className="size-3.5 shrink-0" aria-hidden />
            გამოცდის ბილეთი
          </div>
          <h1
            id="theory-exam-hero-heading"
            className="text-xl font-bold tracking-tight break-words text-foreground sm:text-2xl md:text-3xl"
          >
            თეორიის გამოცდის სიმულაცია
          </h1>
          <p className="max-w-xl text-sm leading-relaxed break-words text-muted-foreground md:text-base">
            ოფიციალური ფორმატი —{" "}
            <span className="font-medium text-foreground">
              რეგისტრაცია არ სჭირდება
            </span>
            . კატეგორია {licenseLabel}: შემთხვევითი კითხვები ოფიციალური
            გამოცდის ბილეთებიდან, პასუხის შემდეგ ცვლილება აღარ შეიძლება.
          </p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-background/80 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-foreground sm:px-3 sm:text-xs">
              <Play className="size-3 shrink-0" aria-hidden />
              {examQuestions} კითხვა
            </span>
            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-amber-950 sm:px-3 sm:text-xs dark:text-amber-100">
              ≤ {examMaxErrors} შეცდომა
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium tabular-nums sm:px-3 sm:text-xs">
              <Clock className="size-3 shrink-0 opacity-70" aria-hidden />
              {examMinutes} წთ
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-800 sm:px-3 sm:text-xs dark:text-emerald-200">
              უფასო
            </span>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="flex min-w-0 flex-col gap-4 rounded-[1.35rem] border border-white/60 bg-white/75 p-4 shadow-[0_12px_40px_rgb(2_132_199_/_10%)] backdrop-blur-md sm:gap-5 sm:p-5 dark:border-white/10 dark:bg-card/80">
            {examTypeControl ? (
              <div className="min-w-0">{examTypeControl}</div>
            ) : null}
            <div className="flex min-w-0 items-center gap-4">
              {statsPending ? (
                <LoadingRow message="" size={56} />
              ) : (
                <TheoryCatalogReadinessRing percent={readinessPercent} />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-base font-semibold leading-snug text-foreground">
                  {statsPending
                    ? "იტვირთება…"
                    : readinessPercent >= 100
                      ? "გამოცდის ბილეთები მზადაა"
                      : "კითხვები ივსება"}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {statsPending
                    ? "ვამოწმებთ კითხვებს"
                    : readinessPercent >= 100
                      ? "შეგიძლია დაიწყო სიმულაცია — საკმარისი რაოდენობის კითხვა უკვე ხელმისაწვდომია."
                      : "სრული გამოცდისთვის კიდევ სჭირდება დამატებითი კითხვები."}
                </p>
                <p className="text-xs font-medium text-muted-foreground/90 tabular-nums">
                  {questionCount.toLocaleString("ka-GE")} კითხვა ·{" "}
                  {ticketCount} ბილეთი
                </p>
              </div>
            </div>

            {inProgress ? (
              <ConfigPair
                continuing={continuing}
                restarting={restarting}
                onContinue={onContinue}
                onRestart={onRestart}
                statsPending={statsPending}
              />
            ) : (
              <Button
                type="button"
                size="lg"
                className="h-12 w-full min-w-0 gap-2.5 rounded-2xl bg-primary text-base font-semibold text-primary-foreground shadow-[0_10px_32px_rgb(2_132_199_/_32%)] transition-all hover:bg-primary/95 hover:shadow-[0_14px_36px_rgb(2_132_199_/_38%)] disabled:opacity-50"
                disabled={!canStart || starting || statsPending}
                onClick={onStart}
                aria-busy={starting}
              >
                {starting ? (
                  <LoadingRow message="" size={20} />
                ) : (
                  <Play className="size-5 fill-current" aria-hidden />
                )}
                {starting ? "გამოცდა იწყება..." : "გამოცდის დაწყება"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {inProgress ? (
        <p className="relative mt-5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-900 dark:text-sky-100">
          <span className="font-semibold">გაგრძელება</span> — იქიდან, სადაც
          შეჩერდი.{" "}
          <span className="font-semibold">თავიდან დაწყება</span> — ახალი შემთხვევითი
          კითხვები (მიმდინარე პროგრესი დაიხურება).
        </p>
      ) : canStart ? (
        <p className="relative mt-5 text-sm text-muted-foreground">
          დააჭირე „გამოცდის დაწყება“ — კითხვები შემთხვევით აირჩევა.
        </p>
      ) : !statsPending ? (
        <p className="relative mt-5 text-sm text-muted-foreground">
          გამოცდის დასაწყებად საჭიროა საკმარისი რაოდენობის კითხვა ამ კატეგორიის ბილეთებში.
        </p>
      ) : null}
    </section>
  );
}

function ConfigPair({
  continuing,
  restarting,
  onContinue,
  onRestart,
  statsPending,
}: {
  continuing: boolean;
  restarting: boolean;
  onContinue: () => void;
  onRestart: () => void;
  statsPending: boolean;
}) {
  const busy = continuing || restarting;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <Button
        type="button"
        size="lg"
        className="h-11 gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-md hover:bg-primary/95"
        disabled={busy || statsPending}
        onClick={onContinue}
        aria-busy={continuing}
      >
        {continuing ? (
          <LoadingRow message="" size={18} />
        ) : (
          <Play className="size-4 fill-current" aria-hidden />
        )}
        {continuing ? "იტვირთება..." : "გაგრძელება"}
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        className="h-11 gap-2 rounded-2xl border-border/70 bg-white/80 font-medium backdrop-blur-sm hover:bg-white dark:bg-white/5"
        disabled={busy || statsPending}
        onClick={onRestart}
        aria-busy={restarting}
      >
        {restarting ? (
          <LoadingRow message="" size={18} />
        ) : (
          <RotateCcw className="size-4" aria-hidden />
        )}
        {restarting ? "მზადდება..." : "თავიდან დაწყება"}
      </Button>
    </div>
  );
}