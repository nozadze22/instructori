"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Loader2, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  cancelSubscription,
  fetchMySubscriptions,
  resumeSubscription,
  startChangeSubscriptionCard,
  type InstructorSubscription,
} from "@/features/payments/api/payments";
import { cn } from "@/lib/utils";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const statusKa: Record<InstructorSubscription["status"], string> = {
  ACTIVE: "აქტიური",
  CANCELLED: "გაუქმებული",
  PAST_DUE: "გადახდა ვერ მოხდა",
};

export function SubscriptionManagePanel({
  serviceSlug,
}: {
  serviceSlug?: string;
}) {
  const queryClient = useQueryClient();
  const subs = useQuery({
    queryKey: ["payments", "subscriptions", "me"],
    queryFn: fetchMySubscriptions,
  });

  const cancel = useMutation({
    mutationFn: (id: string) => cancelSubscription(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["payments", "subscriptions", "me"],
      });
    },
  });

  const resume = useMutation({
    mutationFn: (id: string) => resumeSubscription(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["payments", "subscriptions", "me"],
      });
    },
  });

  const changeCard = useMutation({
    mutationFn: (id: string) => startChangeSubscriptionCard(id),
    onSuccess: (data) => {
      window.location.assign(data.redirectUrl);
    },
  });

  if (subs.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 px-4 py-6 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        გამოწერა იტვირთება...
      </div>
    );
  }

  if (subs.isError || !subs.data) {
    return null;
  }

  if (!subs.data.subscriptionsEnabled) {
    return (
      <p className="rounded-2xl border border-dashed border-border/70 px-4 py-3 text-sm text-muted-foreground">
        ავტომატური განახლება ამ გარემოში გამორთულია. პერიოდის ბოლოს ხელახლა აირჩიე
        პაკეტი.
      </p>
    );
  }

  const items = subs.data.items.filter((item) =>
    serviceSlug ? item.service.slug === serviceSlug : true,
  );
  const active =
    items.find(
      (item) => item.status === "ACTIVE" || item.status === "PAST_DUE",
    ) ?? items[0];

  if (!active) {
    return (
      <p className="rounded-2xl border border-dashed border-border/70 px-4 py-3 text-sm text-muted-foreground">
        ავტომატური ჩამოჭრა ჯერ არ არის ჩართული. შემდეგ გადახდაზე მონიშნე ბარათის
        შენახვა.
      </p>
    );
  }

  const cardLabel = active.paymentMethod?.last4
    ? `${active.paymentMethod.brand ?? "ბარათი"} •••• ${active.paymentMethod.last4}`
    : active.paymentMethod
      ? (active.paymentMethod.brand ?? "შენახული ბარათი")
      : "ბარათი არ არის";

  const canManageCard =
    active.status === "ACTIVE" || active.status === "PAST_DUE";

  return (
    <section
      className={cn(
        "overflow-hidden rounded-[1.5rem] border border-primary/15 bg-white shadow-sm ring-1 ring-black/5 dark:bg-surface-low",
      )}
    >
      <div className="border-b border-border/50 px-5 py-4 sm:px-6">
        <p className="text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
          ავტომატური განახლება
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{active.service.name}</h3>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
              active.status === "ACTIVE" && !active.cancelAtPeriodEnd
                ? "bg-emerald-500/12 text-emerald-800 ring-emerald-500/30"
                : active.status === "PAST_DUE"
                  ? "bg-amber-500/12 text-amber-900 ring-amber-500/30"
                  : "bg-muted text-muted-foreground ring-border",
            )}
          >
            {active.cancelAtPeriodEnd
              ? "გაუქმდება პერიოდის ბოლოს"
              : statusKa[active.status]}
          </span>
        </div>
      </div>

      <dl className="grid gap-px bg-border/40 sm:grid-cols-2">
        <div className="bg-white px-5 py-4 dark:bg-surface-low sm:px-6">
          <dt className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
            შემდეგი ჩამოჭრა
          </dt>
          <dd className="mt-1 font-semibold">
            {formatDate(active.nextChargeAt)}
          </dd>
          <dd className="mt-0.5 text-sm text-muted-foreground">
            ₾{active.renewPriceGel}
          </dd>
        </div>
        <div className="bg-white px-5 py-4 dark:bg-surface-low sm:px-6">
          <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
            <CreditCard className="size-3.5 text-primary" aria-hidden />
            გადახდის საშუალება
          </dt>
          <dd className="mt-1 font-semibold">{cardLabel}</dd>
          <dd className="mt-0.5 text-sm text-muted-foreground">
            შეცვლა ხდება ბანკის გვერდზე
          </dd>
        </div>
      </dl>

      {active.status === "PAST_DUE" ? (
        <p className="flex items-start gap-2 border-t border-border/50 px-5 py-3 text-sm text-amber-900 sm:px-6 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          ბოლო ჩამოჭრა ვერ მოხერხდა
          {active.lastChargeError ? `: ${active.lastChargeError}` : ""}.
          სცადე ბარათის შეცვლა ან დაელოდე ხელახალ მცდელობას.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-border/50 px-5 py-4 sm:px-6">
        {canManageCard ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            disabled={changeCard.isPending}
            onClick={() => {
              if (
                window.confirm(
                  `ბანკის გვერდზე გადახდით შეინახება ახალი ბარათი. თანხა ₾${active.renewPriceGel} — პერიოდიც განახლდება. გავაგრძელოთ?`,
                )
              ) {
                void changeCard.mutateAsync(active.id);
              }
            }}
          >
            {changeCard.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <CreditCard className="size-4" aria-hidden />
            )}
            ბარათის შეცვლა
          </Button>
        ) : null}
        {active.status !== "CANCELLED" && !active.cancelAtPeriodEnd ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            disabled={cancel.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "გაუქმდეს ავტომატური ჩამოჭრა პერიოდის ბოლოს? მიმდინარე წვდომა შენარჩუნდება ვადამდე.",
                )
              ) {
                void cancel.mutateAsync(active.id);
              }
            }}
          >
            {cancel.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            გამოწერის გაუქმება
          </Button>
        ) : null}
        {active.cancelAtPeriodEnd && active.status === "ACTIVE" ? (
          <Button
            type="button"
            className="rounded-xl"
            disabled={resume.isPending}
            onClick={() => void resume.mutateAsync(active.id)}
          >
            {resume.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            გაუქმების გაუქმება
          </Button>
        ) : null}
        {changeCard.isError ? (
          <p className="w-full text-sm text-destructive">
            {changeCard.error instanceof Error
              ? changeCard.error.message
              : "ბარათის შეცვლა ვერ დაიწყო"}
          </p>
        ) : null}
      </div>
    </section>
  );
}