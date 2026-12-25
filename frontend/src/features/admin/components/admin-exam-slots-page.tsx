"use client";

import type { ReactNode } from "react";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  useAdminExamSlotsStatus,
  useSyncExamSlotsAdmin,
} from "@/features/exam-slots/hooks/exam-slots";
import {
  PageEyebrow,
  PageFrame,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

function formatWhen(iso: string | null) {
  if (!iso) return "ჯერ არა";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tbilisi",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("day")}.${value("month")}.${value("year")}, ${value("hour")}:${value("minute")}`;
}

function formatCount(value: number | undefined, loading: boolean) {
  if (loading) return "—";
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

export function AdminExamSlotsPage() {
  const status = useAdminExamSlotsStatus();
  const sync = useSyncExamSlotsAdmin();
  const data = status.data;
  const running = Boolean(data?.running);
  const categories = data?.categories ?? [];
  const maxSlots = Math.max(...categories.map((category) => category.slotCount), 1);
  const statusLabel = running
    ? "მიმდინარეობს"
    : data?.interrupted
      ? "შეწყდა"
      : "მზადაა";

  return (
    <PageFrame ambient={false}>
      <section className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-end md:justify-between md:p-7">
          <div className="max-w-2xl">
            <PageEyebrow icon={<CalendarClock className="size-3.5" />}>
              ადმინისტრაცია
            </PageEyebrow>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight md:text-4xl">
              გამოცდის თავისუფალი ადგილები
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground md:text-base">
              ქალაქები ინახება ჩვენს ბაზაში. სააგენტოდან თავისუფალი თარიღები და
              დროები ავტომატურად იხლება დაახლოებით ყოველ 20 წუთში. ხელით
              გაშვებული სინქი ყველა კატეგორიას თავიდან წამოიღებს.
            </p>
          </div>
          <Button
            className="h-12 cursor-pointer rounded-2xl px-5 text-sm font-semibold shadow-sm"
            onClick={() => sync.mutate()}
            disabled={sync.isPending || running}
          >
            <RefreshCw className={cn("size-4", running && "animate-spin")} />
            {running ? "სრული სინქი მიმდინარეობს..." : "თავიდან წამოიღე ყველაფერი"}
          </Button>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="სტატუსი"
          value={statusLabel}
          hint={running ? "სააგენტოდან იტვირთება" : "შემდეგი სინქისთვის მზადაა"}
          icon={<RefreshCw className={cn("size-4", running && "animate-spin")} />}
          tone={running ? "active" : data?.interrupted ? "warn" : "ready"}
        />
        <StatCard
          label="თავისუფალი ადგილი"
          value={formatCount(data?.slotCount, status.isLoading)}
          hint="ყველა კატეგორია ერთად"
          icon={<CalendarClock className="size-4" />}
        />
        <StatCard
          label="ქალაქი"
          value={formatCount(data?.centerCount, status.isLoading)}
          hint="ბაზაში შენახული ცენტრები"
          icon={<MapPin className="size-4" />}
        />
        <StatCard
          label="შეტყობინების გამოწერა"
          value={formatCount(data?.watchCount, status.isLoading)}
          hint="აქტიური მომხმარებლები"
          icon={<Bell className="size-4" />}
        />
      </section>

      <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
              running
                ? "bg-primary text-primary-foreground"
                : "bg-primary/10 text-primary",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                running ? "animate-pulse bg-white" : "bg-primary",
              )}
            />
            {running ? "სინქი მიმდინარეობს" : "სინქი არ მიმდინარეობს"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-low px-3 py-1 text-xs font-semibold text-muted-foreground">
            <CheckCircle2 className="size-3.5" />
            {data?.baselineReady
              ? "საწყისი მონაცემები მზადაა"
              : "საწყისი სინქი ჯერ არ დასრულებულა"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <TimeFact label="ბოლო გაშვება" value={formatWhen(data?.lastStartedAt ?? null)} />
          <TimeFact label="ბოლო დასრულება" value={formatWhen(data?.lastFinishedAt ?? null)} />
          <TimeFact label="ბოლო წარმატება" value={formatWhen(data?.lastSuccessAt ?? null)} />
          <TimeFact
            label="შემდეგი ავტომატური სინქი"
            value={formatWhen(data?.nextSyncAt ?? null)}
          />
          <TimeFact
            label="შეცდომა"
            value={data?.lastError ?? "შეცდომა არ არის"}
            muted={!data?.lastError}
          />
        </div>

        {data?.interrupted ? (
          <p className="mt-4 rounded-2xl bg-surface-low px-4 py-3 text-sm text-muted-foreground">
            ბოლო გაშვება არ დასრულებულა. შეგიძლია თავიდან გაუშვა სრული სინქი.
          </p>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-sm font-semibold">კატეგორიები</p>
            <p className="text-xs text-muted-foreground">
              პირველი და განმეორებითი გასვლა ცალ-ცალკე
            </p>
          </div>
          <Sparkles className="size-4 text-primary" />
        </div>
        <div className="divide-y divide-border">
          {status.isLoading
            ? Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse bg-surface-low/60" />
              ))
            : categories.map((category) => {
                const share = Math.round((category.slotCount / maxSlots) * 100);
                return (
                  <article key={category.code} className="px-5 py-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold">{category.nameKa}</h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                          სულ {formatCount(category.slotCount, false)} ადგილი
                        </p>
                      </div>
                      <p className="text-2xl font-extrabold tracking-tight">
                        {formatCount(category.slotCount, false)}
                      </p>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-low">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <CountChip
                        label="პირველი გასვლა"
                        value={category.firstAttemptSlots}
                      />
                      <CountChip
                        label="განმეორებითი გასვლა"
                        value={category.repeatAttemptSlots}
                      />
                    </div>
                  </article>
                );
              })}
        </div>
      </section>
    </PageFrame>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone?: "default" | "ready" | "active" | "warn";
}) {
  return (
    <article className="rounded-[1.5rem] border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {label}
        </p>
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-xl",
            tone === "active" && "bg-primary text-primary-foreground",
            tone === "ready" && "bg-primary/10 text-primary",
            tone === "warn" && "bg-amber-500/10 text-amber-700",
            tone === "default" && "bg-primary/10 text-primary",
          )}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}

function TimeFact({
  label,
  value,
  muted = false,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-surface-low px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-sm font-semibold", muted && "text-muted-foreground")}>
        {value}
      </p>
    </div>
  );
}

function CountChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-surface-low px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-sm font-semibold",
          value === 0 && "text-muted-foreground",
        )}
      >
        {formatCount(value, false)}
      </p>
    </div>
  );
}
