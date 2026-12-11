"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Package, Receipt } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { getMe } from "@/features/auth/login/api/login";
import { appHomeForUser } from "@/lib/auth-paths";
import { fetchPaymentOrder } from "@/features/payments/api/payments";
import { formatPackageDuration } from "@/features/payments/components/package-plan-catalog-ui";

const PAID = "PAID";
const TERMINAL_FAIL = new Set(["FAILED", "EXPIRED", "CANCELLED"]);

export function PaymentSuccessStatusPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();

  const order = useQuery({
    queryKey: ["payments", "order", orderId],
    queryFn: () => fetchPaymentOrder(orderId),
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === PAID || (status && TERMINAL_FAIL.has(status))) {
        return false;
      }
      return 2500;
    },
  });

  useEffect(() => {
    if (order.data?.status !== PAID) return;
    void queryClient.invalidateQueries({ queryKey: ["me"] });
    void queryClient.invalidateQueries({ queryKey: ["payments"] });
    let timer: number | undefined;
    void getMe().then((user) => {
      queryClient.setQueryData(["me"], user);
      if (user.accessStatus === "ACTIVE") {
        timer = window.setTimeout(() => {
          router.replace(appHomeForUser(user));
        }, 3500);
      }
    });
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [order.data?.status, queryClient, router]);

  if (!orderId) {
    return (
      <StatusShell title="შეკვეთა ვერ მოიძებნა">
        <Button render={<Link href="/packages" />} nativeButton={false}>
          პაკეტებზე
        </Button>
      </StatusShell>
    );
  }

  if (order.isLoading || !order.data) {
    return (
      <StatusShell title="გადახდა მუშავდება">
        <Loader2 className="mx-auto size-8 animate-spin text-primary" />
        <p className="mt-4 text-sm text-muted-foreground">
          ბანკის დადასტურების მოლოდინი — გვერდი ავტომატურად განახლდება.
        </p>
      </StatusShell>
    );
  }

  if (order.data.status === PAID) {
    const name =
      order.data.purchasedServiceName ??
      order.data.service?.name ??
      "პაკეტი";
    const duration =
      order.data.purchasedDurationDays ??
      order.data.service?.durationDays ??
      null;
    const amount =
      order.data.purchasedPriceGel ?? order.data.amountGel;

    return (
      <StatusShell title="გადახდა დადასტურებულია">
        <div className="mt-4 space-y-3 rounded-2xl border border-border/60 bg-muted/30 px-4 py-4 text-left text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <Package className="size-4 text-primary" aria-hidden />
            {name}
            {duration != null ? (
              <span className="font-normal text-muted-foreground">
                · {formatPackageDuration(duration)}
              </span>
            ) : null}
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-primary">
            ₾{amount}
          </p>
          {order.data.invoiceNumber ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Receipt className="size-3.5" aria-hidden />
              ინვოისი {order.data.invoiceNumber}
            </p>
          ) : null}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          პაკეტი გააქტიურდა. შეგიძლია ნახო გამოწერა ან ინვოისი.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/my-package" />} nativeButton={false}>
            ჩემი პაკეტი
          </Button>
          <Button
            variant="outline"
            render={<Link href="/my-invoices" />}
            nativeButton={false}
          >
            ინვოისები
          </Button>
        </div>
      </StatusShell>
    );
  }

  if (TERMINAL_FAIL.has(order.data.status)) {
    return (
      <StatusShell title="გადახდა ვერ დასრულდა">
        <p className="text-muted-foreground">
          სტატუსი: {order.data.status}. შეგიძლია ხელახლა სცადო.
        </p>
        <Button
          className="mt-6"
          render={<Link href="/packages" />}
          nativeButton={false}
        >
          პაკეტების არჩევა
        </Button>
      </StatusShell>
    );
  }

  return (
    <StatusShell title="გადახდა მუშავდება">
      <p className="text-muted-foreground">
        სტატუსი: {order.data.status}. დადასტურება ხდება ბანკისგან.
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-6"
        onClick={() => void order.refetch()}
      >
        სტატუსის განახლება
      </Button>
    </StatusShell>
  );
}

export function PaymentFailStatusPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim();

  return (
    <StatusShell title="გადახდა არ დასრულდა">
      <p className="text-muted-foreground">
        თანხა არ ჩამოგეჭრათ, თუ ბანკში ტრანზაქცია არ დადასტურდა. შეგიძლია ხელახლა
        აირჩიო პაკეტი და გადახდა სცადო.
      </p>
      {orderId ? (
        <p className="mt-2 text-xs text-muted-foreground">შეკვეთა: {orderId}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button render={<Link href="/packages" />} nativeButton={false}>
          პაკეტების არჩევა
        </Button>
        <Button
          variant="outline"
          render={<Link href="/profile/settings" />}
          nativeButton={false}
        >
          ანგარიშის პარამეტრები
        </Button>
      </div>
    </StatusShell>
  );
}

function StatusShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-4 w-full">{children}</div>
    </main>
  );
}