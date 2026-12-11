"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  CreditCard,
  Home,
  Lock,
  LogOut,
  Package,
  Route,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

import { useGetMe, useLogout } from "@/features/auth/login/hooks/login";
import {
  PackageSelectionSteps,
  packagePurchaseButtonFeaturedClassName,
} from "@/features/payments/components/package-plan-catalog-ui";
import { isAuthSessionLost } from "@/lib/auth-session";
import { appHomeForUser } from "@/lib/auth-paths";
import { APP_BRAND_NAME_LATIN } from "@/lib/site-config";
import { cn } from "@/lib/utils";

function PendingLoading() {
  return (
    <main className="relative z-10 flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] size-[40%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute right-[5%] bottom-[-5%] size-[35%] rounded-full bg-amber-500/10 blur-[100px]" />
      </div>
      <div className="relative z-10 w-full max-w-5xl animate-pulse rounded-[1.75rem] border border-border/60 bg-white/90 p-8 shadow-2xl sm:p-10 dark:bg-surface-low/95">
        <div className="mx-auto mb-6 size-14 rounded-2xl bg-muted" />
        <div className="mx-auto h-7 w-56 rounded-lg bg-muted" />
        <div className="mx-auto mt-4 h-4 w-full max-w-md rounded bg-muted" />
        <div className="mx-auto mt-2 h-4 w-4/5 rounded bg-muted" />
      </div>
    </main>
  );
}

type PendingStep = {
  done: boolean;
  label: string;
  detail: string;
  active?: boolean;
  required?: boolean;
};

const highlightSurfaceClass =
  "border-primary/30 bg-linear-to-br from-primary/10 via-white/40 to-sky-500/8 shadow-sm shadow-primary/10 dark:from-primary/15 dark:via-surface-low/80";
const highlightTextClass = "text-primary";
const accentBadgeClass =
  "border-primary/35 bg-primary/12 text-primary dark:text-primary";

function PackageSelectButton({ className }: { className?: string }) {
  return (
    <Button
      render={<Link href="/packages" />}
      nativeButton={false}
      size="lg"
      className={cn(
        "h-12 w-full sm:h-14 sm:text-lg",
        packagePurchaseButtonFeaturedClassName,
        className,
      )}
    >
      <Package className="size-5" aria-hidden />
      პაკეტის არჩევა და გადახდა
    </Button>
  );
}

function StepRow({
  step,
  showConnector,
}: {
  step: PendingStep;
  showConnector: boolean;
}) {
  return (
    <li
      className={cn(
        "relative flex gap-4 pb-6 last:pb-0",
        showConnector &&
          "before:absolute before:top-9 before:left-[17px] before:h-[calc(100%-1.25rem)] before:w-px before:bg-linear-to-b before:from-emerald-500/50 before:via-primary/25 before:to-border/60",
      )}
    >
      <span
        className={cn(
          "relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full border-2",
          step.done &&
            "border-emerald-500/45 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
          step.active &&
            step.required &&
            "border-primary/50 bg-primary/15 text-primary shadow-md shadow-primary/20",
          step.active &&
            !step.required &&
            "border-primary/50 bg-primary/12 text-primary shadow-sm shadow-primary/15",
          !step.done &&
            !step.active &&
            "border-border bg-muted/40 text-muted-foreground",
        )}
      >
        {step.done ? (
          <CheckCircle2 className="size-4.5" aria-hidden />
        ) : step.active ? (
          <CreditCard className="size-4.5" aria-hidden />
        ) : (
          <Circle className="size-3 fill-current" aria-hidden />
        )}
      </span>
      <div
        className={cn(
          "min-w-0 flex-1 pt-0.5",
          step.active &&
            step.required &&
            cn("rounded-xl border px-4 py-3 -mx-1", highlightSurfaceClass),
          step.active &&
            !step.required &&
            "rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 -mx-1",
        )}
      >
        <p
          className={cn(
            "text-sm font-semibold sm:text-base",
            step.active && step.required && highlightTextClass,
            (step.done || step.active) && !step.required && "text-foreground",
            !step.done && !step.active && "text-muted-foreground",
          )}
        >
          {step.label}
          {step.active && step.required ? (
            <span
              className={cn(
                "ml-2 inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase",
                accentBadgeClass,
              )}
            >
              სავალდებულო
            </span>
          ) : null}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {step.detail}
        </p>
      </div>
    </li>
  );
}

function UnlockFeature({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Route;
  title: string;
  description: string;
}) {
  return (
    <li className="flex gap-3 rounded-2xl border border-border/60 bg-white/70 p-4 shadow-sm ring-1 ring-black/[0.03] dark:bg-surface-lowest/60">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-linear-to-br from-primary/15 to-sky-500/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 text-left">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {description}
        </p>
      </div>
    </li>
  );
}

export function PendingAccessScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me, isLoading, isError, error } = useGetMe();
  const apiUnreachable = isError && Boolean(me);
  const { mutate: logout, isPending } = useLogout();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthSessionLost(me, isLoading, isError, error)) {
      router.replace("/login");
      return;
    }
    if (!me) return;
    if (me.role === "ADMIN") {
      router.replace("/admin");
      return;
    }
    if (me.accessStatus === "ACTIVE") {
      router.replace(appHomeForUser(me));
      return;
    }
  }, [error, isError, isLoading, me, router]);

  useEffect(() => {
    if (
      isLoading ||
      isError ||
      !me ||
      me.accessStatus !== "PENDING"
    ) {
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["me"] });
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [isError, isLoading, me, queryClient]);

  if (isLoading || !me) {
    return <PendingLoading />;
  }

  if (me.role !== "INSTRUCTOR" || me.accessStatus === "ACTIVE") {
    return <PendingLoading />;
  }

  const first = me.fullName.trim().split(/\s+/)[0] ?? me.fullName;

  const steps: PendingStep[] = [
    {
      done: true,
      label: "ანგარიში შეიქმნა",
      detail: `ელფოსტა: ${me.email}`,
    },
    {
      done: false,
      active: true,
      required: true,
      label: "პაკეტის შეძენა",
      detail:
        "აირჩიე შენთვის შესაფერისი პაკეტი და დაასრულე გადახდა ბანკის დაცულ გვერდზე. ეს ნაბიჯი გარეშე ინსტრუქტორის სივრცე არ იხსნება.",
    },
    {
      done: false,
      label: "სრული წვდომა პლატფორმაზე",
      detail:
        "წარმატებული გადახდის შემდეგ ანგარიში ავტომატურად გააქტიურდება — შეგიძლია პროფილი, მარშრუტები, ჩატი და სტუდენტების მართვა.",
    },
  ];

  return (
    <main className="relative z-10 flex min-h-[calc(100vh-4rem)] w-full items-center justify-center overflow-hidden px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(ellipse_80%_55%_at_50%_-5%,color-mix(in_oklch,var(--primary)_16%,transparent),transparent)]" />
        <div className="absolute -top-20 -left-28 size-80 rounded-full bg-sky-400/12 blur-3xl" />
        <div className="absolute top-24 -right-16 size-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-40 w-[min(100%,40rem)] -translate-x-1/2 rounded-full bg-amber-400/8 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-5xl lg:max-w-6xl">
        <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-white/90 shadow-2xl shadow-primary/8 ring-1 ring-white/50 backdrop-blur-sm dark:bg-surface-low/95">
          <div className="relative border-b border-border/50 bg-linear-to-br from-primary/8 via-transparent to-sky-500/6 px-6 py-8 text-center sm:px-12 sm:py-10">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent" />

            <span
              className={cn(
                "mx-auto mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold tracking-wide uppercase",
                accentBadgeClass,
              )}
            >
              <AlertCircle className="size-3.5" aria-hidden />
              შემდეგი ნაბიჯი · პაკეტი
            </span>

            <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-linear-to-br from-primary/20 to-sky-500/15 text-primary shadow-lg shadow-primary/15">
              <Package className="size-8" aria-hidden />
            </div>

            <h1 className="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              მოგესალმები, {first}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {APP_BRAND_NAME_LATIN}-ზე ინსტრუქტორის ანგარიში მზადაა. სამუშაო
              ფუნქციების გასახსნელად{" "}
              <span className={cn("font-bold", highlightTextClass)}>
                აირჩიე პაკეტი და დაასრულე გადახდა
              </span>
              — ერთი ნაბიჯი დარჩა.
            </p>

            <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border/60 bg-surface-container/40 px-4 py-5 shadow-inner sm:px-6">
              <p className="mb-4 text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                რეგისტრაციის პროგრესი
              </p>
              <PackageSelectionSteps activeIndex={1} />
            </div>
          </div>

          <div className="grid gap-8 px-6 py-8 sm:px-10 sm:py-9 lg:grid-cols-12 lg:gap-10 lg:px-12">
            <div className="min-w-0 lg:col-span-7">
              {apiUnreachable ? (
                <p className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:text-amber-100">
                  სერვერთან დაკავშირება დროებით ვერ მოხერხდა. შეამოწმე რომ backend
                  გაშვებულია და გადატვირთე გვერდი.
                </p>
              ) : null}

              <ol className="space-y-0">
                {steps.map((step, index) => (
                  <StepRow
                    key={step.label}
                    step={step}
                    showConnector={index < steps.length - 1}
                  />
                ))}
              </ol>

              <div className="mt-8">
                <p className="mb-3 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  რას მიიღებ აქტიური პაკეტით
                </p>
                <ul className="grid list-none gap-3 p-0 sm:grid-cols-2">
                  <UnlockFeature
                    icon={Route}
                    title="მარშრუტები და პრაქტიკა"
                    description="საგამოცდო მარშრუტები, პრაქტიკის ჩანაწერები და ინსტრუმენტები."
                  />
                  <UnlockFeature
                    icon={Users}
                    title="სტუდენტები და ჩატი"
                    description="ჯგუფი, შეტყობინებები და კავშირი სტუდენტებთან ერთ პლატფორმაზე."
                  />
                </ul>
              </div>

              <p className="mt-6 rounded-2xl border border-border/50 bg-linear-to-r from-muted/30 to-transparent px-4 py-3.5 text-left text-sm leading-relaxed text-muted-foreground">
                გადახდის დადასტურების შემდეგ ამ გვერდზე დაბრუნების ან შესვლისას
                ავტომატურად გადახვედი შენს ინსტრუქტორის სივრცეში. ელფოსტაზეც მიიღებ
                შეტყობინებას.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:hidden">
                <PackageSelectButton className="flex-1" />
                <Button
                  render={<Link href="/" />}
                  nativeButton={false}
                  variant="outline"
                  size="lg"
                  className="h-12 flex-1 rounded-xl text-base font-medium"
                >
                  <Home className="size-4" aria-hidden />
                  მთავარ გვერდზე
                </Button>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div
                className={cn(
                  "sticky top-24 rounded-2xl border p-5 sm:p-6",
                  highlightSurfaceClass,
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Lock className="size-4.5" aria-hidden />
                  </span>
                  <h2 className="text-lg font-bold text-foreground">
                    გააქტიურე სივრცე
                  </h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  პაკეტის გარეშე ინსტრუქტორის ინსტრუმენტები დაბლოკილია.
                  გადახდამდე ხელმისაწვდომია ეს გვერდი, პაკეტების კატალოგი და მთავარი
                  გვერდი.
                </p>

                <ul className="mt-5 space-y-2 text-sm">
                  {[
                    "მარშრუტების რედაქტორი და ჩემი მარშრუტები",
                    "ჩატი და სტუდენტების ჯგუფი",
                    "პრაქტიკა და შეცდომების ჟურნალი",
                    "პროფილის სრული გამოქვეყნება კატალოგში",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-white/60 px-3 py-2.5 dark:bg-surface-lowest/50"
                    >
                      <Lock
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                      <span className="text-foreground/90">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  <PackageSelectButton className="shadow-lg" />
                </div>
                <Button
                  render={<Link href="/" />}
                  nativeButton={false}
                  variant="outline"
                  size="lg"
                  className="mt-3 h-11 w-full rounded-xl border-border/80"
                >
                  <Home className="size-4" aria-hidden />
                  მთავარ გვერდზე დაბრუნება
                </Button>

                <div className="mt-5 flex justify-center border-t border-border/50 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-muted-foreground hover:text-foreground"
                    disabled={isPending}
                    onClick={() => logout()}
                  >
                    <LogOut className="size-4" aria-hidden />
                    {isPending ? "იტვირთება..." : "სხვა ანგარიშით შესვლა"}
                  </Button>
                </div>

                <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  კითხვა გადახდაზე?{" "}
                  <Link
                    href="/contact"
                    className="font-semibold text-primary hover:underline"
                  >
                    დაგვიკავშირდი
                  </Link>
                </p>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}