"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarClock,
  Gift,
  History,
  Package,
  RefreshCw,
} from "lucide-react";
import { useQueryState } from "nuqs";

import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  fetchMyEntitlements,
  type MyEntitlement,
} from "@/features/payments/api/payments";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import {
  displayPackageTitle,
  formatPackageDuration,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { SubscriptionManagePanel } from "@/features/payments/components/subscription-manage-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { searchParams } from "@/lib/search-params";

const statusLabel: Record<MyEntitlement["status"], string> = {
  ACTIVE: "გამოწერა აქტიურია",
  SCHEDULED: "მალე იწყება",
  EXPIRED: "შეჩერებულია",
};

function formatDate(value: string | null, style: "long" | "medium" = "long") {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ka-GE", { dateStyle: style }).format(
    new Date(value),
  );
}

function formatPeriodRange(item: MyEntitlement) {
  const start = formatDate(item.startsAt, "medium");
  if (item.unlimited) return `${start} — შეუზღუდავი`;
  if (!item.expiresAt) return start;
  return `${start} — ${formatDate(item.expiresAt, "medium")}`;
}

function periodProgress(item: MyEntitlement) {
  if (item.unlimited || item.durationDays == null || item.durationDays <= 0) {
    return null;
  }
  const remaining = Math.max(0, item.daysRemaining ?? 0);
  const used = Math.min(item.durationDays, Math.max(0, item.durationDays - remaining));
  return {
    used,
    total: item.durationDays,
    percent: Math.round((used / item.durationDays) * 100),
  };
}

export function InstructorMyPackagePage() {
  const { data: me, isLoading: meLoading } = useGetMe();
  const canLoad = me?.role === "INSTRUCTOR" || me?.role === "ADMIN";
  const entitlements = useQuery({
    queryKey: ["payments", "entitlements", "me"],
    queryFn: fetchMyEntitlements,
    enabled: canLoad,
  });
  if (meLoading || entitlements.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <div className="mx-auto h-[28rem] max-w-3xl animate-pulse rounded-[2rem] bg-muted/50" />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (me?.role !== "INSTRUCTOR" && me?.role !== "ADMIN") {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <p className="py-16 text-center text-sm text-destructive">
            გამოწერის ინფორმაცია მხოლოდ ინსტრუქტორის ანგარიშისთვისაა.
          </p>
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  const items = entitlements.data?.items ?? [];
  const current =
    items.find((item) => item.status === "ACTIVE" && item.isFree) ??
    items.find((item) => item.status === "ACTIVE") ??
    items.find((item) => item.status === "SCHEDULED") ??
    null;
  const past = items.filter((item) => item.status === "EXPIRED");
  const onFreePackage =
    Boolean(me?.instructorOnFreePackage) || Boolean(current?.isFree);

  return (
    <MyPackageContent
      isError={entitlements.isError}
      current={current}
      past={past}
      onFreePackage={onFreePackage}
    />
  );
}

type MyPackageTab = "current" | "history";

function MyPackageContent({
  isError,
  current,
  past,
  onFreePackage,
}: {
  isError: boolean;
  current: MyEntitlement | null;
  past: MyEntitlement[];
  onFreePackage: boolean;
}) {
  const [tab, setTab] = useQueryState(
    "myPackageTab",
    searchParams.myPackageTab,
  );

  const activeTab: MyPackageTab = tab === "history" ? "history" : "current";

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto max-w-3xl text-center">
          <PageHeader
            className="flex-col items-center text-center sm:items-center"
            eyebrow={
              <PageEyebrow icon={<Package className="size-3.5" />}>
                გამოწერა
              </PageEyebrow>
            }
            title="შენი გამოწერა"
            description={
              activeTab === "history"
                ? "წინა პაკეტები — რა იყო შეძენილი და რომელი პერიოდიდან რომელამდე მოქმედებდა."
                : onFreePackage
                  ? "უფასო პაკეტის პერიოდი და დარჩენილი დღეები — გადახდა საჭირო არ არის."
                  : "მიმდინარე პერიოდი, დარჩენილი დღეები, ბარათი და ავტომატური განახლების მართვა."
            }
          />
        </div>

        <div className="mx-auto mt-8 max-w-3xl">
          {onFreePackage && activeTab === "current" ? (
            <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-linear-to-r from-emerald-500/14 to-sky-500/8 px-5 py-4 text-left shadow-sm">
              <div className="flex items-start gap-3">
                <Gift
                  className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-hidden
                />
                <p className="text-sm leading-relaxed text-foreground sm:text-base">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">
                    უფასო ვერსიით სარგებლობ.
                  </span>{" "}
                  ამ პერიოდში პაკეტის ყიდვა და გადახდა საჭირო არ არის.
                </p>
              </div>
            </div>
          ) : null}

          <Tabs
            value={activeTab}
            onValueChange={(value) => void setTab(value as MyPackageTab)}
            className="gap-6"
          >
            <TabsList
              variant="line"
              className="mx-auto flex w-full max-w-md justify-center border-b border-border/60"
            >
              <TabsTrigger value="current" className="flex-1 gap-2 sm:flex-none">
                <Package className="size-4" aria-hidden />
                მიმდინარე
              </TabsTrigger>
              <TabsTrigger value="history" className="flex-1 gap-2 sm:flex-none">
                <History className="size-4" aria-hidden />
                ისტორია
                {past.length > 0 ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                    {past.length}
                  </span>
                ) : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="current" className="mt-0 flex flex-col gap-6">
              {isError ? (
                <p className="text-center text-sm text-destructive">
                  გამოწერის ინფორმაცია ვერ ჩაიტვირთა.
                </p>
              ) : !current ? (
                <EmptySubscription
                  pastCount={past.length}
                  onShowHistory={
                    past.length > 0
                      ? () => void setTab("history")
                      : undefined
                  }
                />
              ) : (
                <>
                  <SubscriptionCard item={current} />
                  {current.isFree ? (
                    <FreePackageNote />
                  ) : (
                    <SubscriptionManagePanel
                      serviceSlug={current.serviceSlug}
                    />
                  )}
                </>
              )}

              <p className="text-center text-sm text-muted-foreground">
                გადახდების ისტორია და ჩამოტვირთვა{" "}
                <Link
                  href="/my-invoices"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  ინვოისების გვერდზე
                </Link>
                . პრობლემის შემთხვევაში{" "}
                <Link
                  href="/support"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  მხარდაჭერა
                </Link>
                .
              </p>
            </TabsContent>

            <TabsContent value="history" className="mt-0 flex flex-col gap-6">
              <EntitlementHistoryList items={past} />
              <p className="text-center text-sm text-muted-foreground">
                თითოეული გადახდის ინვოისი{" "}
                <Link
                  href="/my-invoices"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  ინვოისების გვერდზე
                </Link>
                .
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </PageFrame>
    </PackagesCatalogShell>
  );
}

function FreePackageNote() {
  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
      <p className="flex items-start gap-2 text-foreground">
        <AlertCircle
          className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          aria-hidden
        />
        <span>
          <span className="font-semibold">უფასო პაკეტი</span> — ავტომატური
          განახლება და ბარათი აქ არ სჭირდება. ვადის ამოწურვის შემდეგ შეგიძლია
          იყიდო პაკეტი{" "}
          <Link
            href="/packages"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            კატალოგიდან
          </Link>
          .
        </span>
      </p>
    </div>
  );
}

function SubscriptionCard({ item }: { item: MyEntitlement }) {
  const title = displayPackageTitle({
    name: item.serviceName,
    slug: item.serviceSlug,
  });
  const progress = periodProgress(item);
  const remaining = item.unlimited ? null : (item.daysRemaining ?? 0);
  const isFree = item.isFree;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-[2rem] border bg-white shadow-xl ring-1 ring-black/5 dark:bg-surface-low",
        isFree
          ? "border-emerald-500/30 shadow-emerald-500/10"
          : "border-primary/20 shadow-primary/10",
      )}
    >
      <div
        className={cn(
          "px-6 py-7 sm:px-8 sm:py-8",
          isFree
            ? "bg-gradient-to-br from-emerald-500/14 via-white to-sky-500/10 dark:from-emerald-500/20 dark:via-surface-low dark:to-sky-500/10"
            : "bg-gradient-to-br from-primary/12 via-white to-sky-500/10 dark:from-primary/20 dark:via-surface-low dark:to-sky-500/10",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p
              className={cn(
                "text-xs font-semibold tracking-[0.16em] uppercase",
                isFree ? "text-emerald-700 dark:text-emerald-300" : "text-primary",
              )}
            >
              {isFree ? "უფასო ვერსია" : "მიმდინარე გამოწერა"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {formatPackageDuration(item.durationDays)}
              {isFree ? " · ადმინისტრაციისგან" : " · გამოწერის პერიოდი"}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isFree ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                <Gift className="size-3.5" aria-hidden />
                უფასო
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-500/30 dark:text-emerald-200">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {isFree && item.status === "ACTIVE"
                ? "უფასო პაკეტი აქტიურია"
                : statusLabel[item.status]}
            </span>
          </div>
        </div>

        <div className="mt-8 grid items-end gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              დარჩენილია
            </p>
            <p className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-6xl font-extrabold tracking-tight text-foreground">
                {item.unlimited ? "∞" : remaining}
              </span>
              <span className="text-lg font-medium text-muted-foreground">
                {item.unlimited ? "შეუზღუდავი" : "დღე"}
              </span>
            </p>
          </div>

          {progress ? (
            <div className="pb-2">
              <div className="mb-2 flex justify-between text-xs font-medium text-muted-foreground">
                <span>გავლილია {progress.used} დღე</span>
                <span>{progress.total} დღიდან</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-primary/10">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <dl className="grid gap-px bg-border/70 sm:grid-cols-3">
        <Stat label="პერიოდი" value={formatPackageDuration(item.durationDays)} />
        <Stat label="დაიწყო" value={formatDate(item.startsAt)} />
        <Stat
          label="პერიოდის დასასრული"
          value={item.unlimited ? "არ არის" : formatDate(item.expiresAt)}
        />
      </dl>

      <p className="flex items-start gap-2 border-t border-border/60 px-6 py-4 text-sm leading-relaxed text-muted-foreground sm:px-8">
        {isFree ? (
          <>
            <Gift
              className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
              aria-hidden
            />
            ეს არის უფასო პაკეტი — გადახდა და ავტომატური განახლება ამ პერიოდში
            არ გჭირდება.
          </>
        ) : (
          <>
            <RefreshCw
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
            ქვემოთ შეგიძლია ნახო შემდეგი ჩამოჭრა, შენახული ბარათი და გამოწერის
            გაუქმება. თუ ავტომატური განახლება არ გაქვს, პერიოდის ბოლოს აირჩიე
            პაკეტი{" "}
            <Link
              href="/packages"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              კატალოგიდან
            </Link>
            .
          </>
        )}
      </p>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-6 py-5 dark:bg-surface-low">
      <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <CalendarClock className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-semibold text-foreground">{value}</dd>
    </div>
  );
}

function EntitlementHistoryList({ items }: { items: MyEntitlement[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-[2rem] border border-dashed border-border/80 bg-surface-container/40 px-6 py-14 text-center">
        <HistoryEmptyIcon />
        <h2 className="mt-4 text-lg font-bold">ისტორია ცარიელია</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          როცა პაკეტის პერიოდი დასრულდება, აქ გამოჩნდება პაკეტის სახელი და თარიღები.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <EntitlementHistoryRow key={item.id} item={item} />
      ))}
    </ul>
  );
}

function HistoryEmptyIcon() {
  return (
    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
      <History className="size-6" aria-hidden />
    </div>
  );
}

function EntitlementHistoryRow({ item }: { item: MyEntitlement }) {
  const title = displayPackageTitle({
    name: item.serviceName,
    slug: item.serviceSlug,
  });

  return (
    <li className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-sm ring-1 ring-black/5 dark:bg-surface-low">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <div className="min-w-0 text-left">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            პაკეტი
          </p>
          <p className="mt-1 truncate text-lg font-bold tracking-tight text-foreground">
            {title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatPackageDuration(item.durationDays)}
            {item.isFree
              ? " · უფასო"
              : item.source === "ADMIN_GRANT"
                ? " · ადმინისტრაციისგან"
                : null}
          </p>
        </div>
        <div className="shrink-0 rounded-xl border border-border/70 bg-surface-container/50 px-4 py-3 text-left sm:min-w-[15rem] sm:text-right">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            პერიოდი
          </p>
          <p className="mt-1 text-sm font-semibold leading-snug text-foreground">
            {formatPeriodRange(item)}
          </p>
        </div>
      </div>
    </li>
  );
}

function EmptySubscription({
  pastCount,
  onShowHistory,
}: {
  pastCount: number;
  onShowHistory?: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-[2rem] border border-dashed border-border/80 bg-surface-container/40 px-6 py-16 text-center",
      )}
    >
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Package className="size-6" aria-hidden />
      </div>
      <h2 className="mt-4 text-xl font-bold">გამოწერა ჯერ არ გაქვს</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        {pastCount > 0
          ? "წინა პერიოდი დასრულდა. განახლებისთვის აირჩიე პაკეტი ან დაელოდე ავტომატურ ჩამოჭრას, თუ გამოწერა აქტიურია."
          : "აირჩიე პაკეტი — გადახდის შემდეგ პერიოდი გააქტიურდება."}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          className="rounded-xl"
          render={<Link href="/packages" />}
          nativeButton={false}
        >
          პაკეტის არჩევა
        </Button>
        {onShowHistory ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={onShowHistory}
          >
            <History className="size-4" aria-hidden />
            წინა პაკეტების ისტორია
          </Button>
        ) : null}
      </div>
    </div>
  );
}
