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
  className,
}: TheoryCatalogExamHeroProps) {
  return (
    <section
      id="exam"
      aria-labelledby="theory-exam-hero-heading"
      className={cn(
        "relative scroll-mt-24 overflow-hidden rounded-2xl border border-sky-500/20 bg-gradient-to-br from-sky-500/[0.12] via-card to-card p-6 shadow-[0_20px_48px_-28px_rgba(2,132,199,0.35)] md:p-8",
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

      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-sky-brand uppercase">
            <Timer className="size-3.5" aria-hidden />
            გამოცდის ბილეთი
          </div>
          <h1
            id="theory-exam-hero-heading"
            className="text-2xl font-bold tracking-tight text-foreground md:text-3xl"
          >
            თეორიის გამოცდის სიმულაცია
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            ოფიციალური ფორმატი —{" "}
            <span className="font-medium text-foreground">
              რეგისტრაცია არ სჭირდება
            </span>
            . კატეგორია {licenseLabel}: შემთხვევითი კითხვები ბანკიდან,
            პასუხის შემდეგ ცვლილება აღარ შეიძლება.
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-background/80 px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
              <Play className="size-3" aria-hidden />
              {examQuestions} კითხვა
            </span>
            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-semibold tabular-nums text-amber-950 dark:text-amber-100">
              ≤ {examMaxErrors} შეცდომა
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-3 py-1 text-xs font-medium tabular-nums">
              <Clock className="size-3 opacity-70" aria-hidden />
              {examMinutes} წთ
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200">
              უფასო
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="flex flex-col gap-4 rounded-xl border border-sky-500/15 bg-background/70 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              {statsPending ? (
                <LoadingRow message="" size={56} />
              ) : (
                <TheoryCatalogReadinessRing percent={readinessPercent} />
              )}
              <div className="min-w-0">
                <div className="font-bold text-foreground tabular-nums">
                  {statsPending ? "—" : `${readinessPercent}%`}
                </div>
                <div className="text-sm text-muted-foreground">
                  {statsPending
                    ? "იტვირთება…"
                    : readinessPercent >= 100
                      ? "საკმარისი კითხვა გამოცდისთვის"
                      : "კიდევ ივსება კითხვების არქივი"}
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {questionCount} კითხვა · {ticketCount} ბილეთი
                </div>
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
                className="h-12 w-full gap-2 text-base font-semibold shadow-lg shadow-secondary/25 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                disabled={!canStart || starting || statsPending}
                onClick={onStart}
              >
                {starting ? (
                  <LoadingRow message="" size={20} />
                ) : (
                  <Play className="size-5 fill-current" aria-hidden />
                )}
                გამოცდის დაწყება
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
          ბანკი მზადაა — დაიწყე გამოცდა ერთი დაჭერით.
        </p>
      ) : !statsPending ? (
        <p className="relative mt-5 text-sm text-muted-foreground">
          გამოცდის დასაწყებად საჭიროა საკმარისი კითხვა ბანკში.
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
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <Button
        type="button"
        size="lg"
        className="h-11 gap-2 bg-secondary font-semibold text-secondary-foreground shadow-md hover:bg-secondary/90"
        disabled={busy || statsPending}
        onClick={onContinue}
      >
        {continuing ? (
          <LoadingRow message="" size={18} />
        ) : (
          <Play className="size-4 fill-current" aria-hidden />
        )}
        გაგრძელება
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        className="h-11 gap-2 border-border/80 bg-card font-medium hover:bg-surface-low"
        disabled={busy || statsPending}
        onClick={onRestart}
      >
        {restarting ? (
          <LoadingRow message="" size={18} />
        ) : (
          <RotateCcw className="size-4" aria-hidden />
        )}
        თავიდან დაწყება
      </Button>
    </div>
  );
}