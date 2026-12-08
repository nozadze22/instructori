"use client";

import {
  ArrowRight,
  Loader2,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { PlatformServiceCatalogItem } from "@/features/payments/api/payments";
import {
  displayPackageTitle,
  formatPackageDuration,
} from "@/features/payments/components/package-plan-catalog-ui";
import { cn } from "@/lib/utils";

export function PackageCartSheet({
  open,
  onOpenChange,
  item,
  busy,
  demoMode,
  onCheckout,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: PlatformServiceCatalogItem | null;
  busy?: boolean;
  demoMode?: boolean;
  onCheckout: () => void;
  onRemove: () => void;
}) {
  const title = item ? displayPackageTitle(item) : null;
  const duration = item ? formatPackageDuration(item.durationDays) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-white/10 bg-surface-lowest p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-white/10 px-5 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <ShoppingCart className="size-5" aria-hidden />
            </span>
            <div>
              <SheetTitle className="text-lg">შეძენის კალათა</SheetTitle>
              <SheetDescription className="text-sm">
                {demoMode
                  ? "საქართველოს ბანკის დემო — SM / checkout ნაკადის ჩვენება"
                  : "პაკეტი დაემატა კალათას. დაადასტურე და გადადი checkout-ზე."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex flex-1 flex-col px-5 py-5">
          {!item ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              კალათა ცარიელია. აირჩიეთ პაკეტი კატალოგიდან.
            </p>
          ) : (
            <>
              <CartLineItem
                title={title ?? item.name}
                subtitle={duration}
                priceGel={item.priceGel}
                onRemove={onRemove}
                disabled={busy}
              />

              <div className="mt-auto space-y-4 pt-8">
                <div className="rounded-xl border border-border/70 bg-surface-container/60 px-4 py-3">
                  <SummaryRow label="ქვეჯამი (1 პოზიცია)" value={`₾${item.priceGel}`} />
                  <SummaryRow
                    label="სულ გადასახდელი"
                    value={`₾${item.priceGel}`}
                    emphasis
                  />
                </div>

                <Button
                  type="button"
                  size="lg"
                  className="h-12 w-full rounded-xl text-base shadow-lg shadow-primary/20"
                  disabled={busy}
                  onClick={onCheckout}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <ShoppingBag className="size-4" aria-hidden />
                  )}
                  Checkout
                  <ArrowRight className="size-4" aria-hidden />
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  შემდეგ ნაბიჯზე დაინახავ შეკვეთის შეჯამებას და ბანკის გადახდის
                  ღილაკს.
                </p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function CartLineItem({
  title,
  subtitle,
  priceGel,
  onRemove,
  disabled,
}: {
  title: string;
  subtitle: string | null;
  priceGel: number;
  onRemove: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.06] to-transparent p-4">
      <div className="flex gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/80 text-primary dark:bg-surface-container">
          <ShoppingBag className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground">{title}</p>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
          <p className="mt-2 text-lg font-bold tabular-nums text-primary">
            ₾{priceGel}{" "}
            <span className="text-xs font-medium text-muted-foreground">GEL</span>
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-muted-foreground hover:text-destructive"
          disabled={disabled}
          aria-label="კალათიდან წაშლა"
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 py-1.5 text-sm",
        emphasis && "border-t border-border/60 pt-3 font-semibold",
      )}
    >
      <span className={emphasis ? "text-foreground" : "text-muted-foreground"}>
        {label}
      </span>
      <span
        className={cn(
          "tabular-nums",
          emphasis ? "text-lg text-primary" : "text-foreground",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function PackageCartFab({
  itemCount,
  totalGel,
  onClick,
}: {
  itemCount: number;
  totalGel: number | null;
  onClick: () => void;
}) {
  if (itemCount <= 0) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/25 transition-transform hover:scale-[1.02] active:scale-[0.98] sm:bottom-8 sm:right-8"
    >
      <ShoppingCart className="size-5" aria-hidden />
      კალათა
      <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs tabular-nums">
        {itemCount}
      </span>
      {totalGel != null ? (
        <span className="hidden tabular-nums sm:inline">· ₾{totalGel}</span>
      ) : null}
    </button>
  );
}