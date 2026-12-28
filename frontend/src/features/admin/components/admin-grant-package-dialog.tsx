"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  CalendarDays,
  Gift,
  Infinity,
  Loader2,
  Package,
  Sparkles,
  UserRound,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AdminInstructorEntitlement } from "@/features/admin/api/platform-services";
import type { AdminUser } from "@/features/admin/api/users";
import {
  useAdminPlatformServices,
  useGrantInstructorEntitlement,
  useInstructorEntitlements,
  useRevokeInstructorEntitlement,
} from "@/features/admin/hooks/platform-services";
import {
  hasPackageDiscount,
  priceAfterDiscount,
} from "@/features/payments/lib/package-pricing";
import { cn } from "@/lib/utils";

const DAY_PRESETS = [7, 30, 90, 365] as const;

function formatDate(value: string | null) {
  if (!value) return "უსასრულო";
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function userInitials(fullName: string) {
  return (
    fullName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "IN"
  );
}

type AdminGrantPackageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser | null;
};

export function AdminGrantPackageDialog({
  open,
  onOpenChange,
  user,
}: AdminGrantPackageDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-md"
        className={cn(
          "flex max-h-[92dvh] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-xl",
          "rounded-2xl border-white/20 bg-surface-low shadow-2xl ring-1 ring-white/15",
        )}
      >
        <DialogHeader className="shrink-0 space-y-0 border-b border-white/10 bg-linear-to-br from-primary/20 via-primary/6 to-transparent px-6 py-5">
          <div className="flex items-start gap-4 pr-8">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25">
              <Gift className="size-6" aria-hidden />
            </div>
            <div className="min-w-0 space-y-1.5 pt-0.5">
              <DialogTitle className="text-xl font-semibold tracking-tight">
                უფასო პაკეტი
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                აირჩიე პაკეტი და ვადა — გადახდის გარეშე გაიხსნება წვდომა.
              </DialogDescription>
              {user ? (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/15 bg-background/55 px-3 py-2.5 shadow-sm backdrop-blur-sm">
                  <Avatar className="size-9 border border-primary/20">
                    <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                      {userInitials(user.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </DialogHeader>

        {open && user ? (
          <GrantPackageForm
            key={user.id}
            user={user}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function GrantPackageForm({
  user,
  onClose,
}: {
  user: AdminUser;
  onClose: () => void;
}) {
  const catalog = useAdminPlatformServices();
  const entitlements = useInstructorEntitlements(user.id);
  const grant = useGrantInstructorEntitlement(user.id);
  const revoke = useRevokeInstructorEntitlement(user.id);

  const packages = useMemo(
    () => (catalog.data ?? []).filter((row) => row.isActive),
    [catalog.data],
  );

  const defaultServiceId = packages[0]?.id ?? "";
  const [serviceId, setServiceId] = useState(defaultServiceId);
  const [unlimited, setUnlimited] = useState(false);
  const [durationDays, setDurationDays] = useState("30");
  const [reason, setReason] = useState("");
  const [pendingRevoke, setPendingRevoke] =
    useState<AdminInstructorEntitlement | null>(null);
  const [revokeOpen, setRevokeOpen] = useState(false);
  // Snapshot once on mount (form remounts per user) — avoid Date.now() in render.
  const [nowMs] = useState(() => Date.now());

  const selectedServiceId =
    serviceId && packages.some((pkg) => pkg.id === serviceId)
      ? serviceId
      : defaultServiceId;

  const selectedPackage =
    packages.find((pkg) => pkg.id === selectedServiceId) ?? null;

  const activeRows = useMemo(
    () => (entitlements.data ?? []).filter((row) => !row.revokedAt),
    [entitlements.data],
  );

  const parsedDays = Number(durationDays);
  const daysValid =
    unlimited || (Number.isInteger(parsedDays) && parsedDays >= 1);
  const canSubmit =
    Boolean(selectedServiceId) && daysValid && !grant.isPending;

  return (
    <>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Package className="size-4 text-primary" aria-hidden />
            <h3 className="text-sm font-semibold tracking-tight">პაკეტი</h3>
          </div>

          {catalog.isLoading ? (
            <div className="grid gap-2">
              <div className="h-16 animate-pulse rounded-2xl bg-muted/60" />
              <div className="h-16 animate-pulse rounded-2xl bg-muted/40" />
            </div>
          ) : packages.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border/70 bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
              აქტიური პაკეტი კატალოგში არ არის.
            </p>
          ) : (
            <ul className="grid gap-2">
              {packages.map((pkg) => {
                const selected = pkg.id === selectedServiceId;
                return (
                  <li key={pkg.id}>
                    <button
                      type="button"
                      onClick={() => setServiceId(pkg.id)}
                      className={cn(
                        "flex w-full items-start justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-colors",
                        selected
                          ? "border-primary/50 bg-primary/10 shadow-sm shadow-primary/10"
                          : "border-border/70 bg-card/60 hover:border-primary/30 hover:bg-primary/5",
                      )}
                    >
                      <span className="min-w-0 space-y-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {pkg.name}
                          </span>
                          {selected ? (
                            <Badge className="rounded-md bg-primary px-1.5 py-0 text-[10px] font-bold text-primary-foreground">
                              არჩეული
                            </Badge>
                          ) : null}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {pkg.durationDays != null
                            ? `კატალოგის ვადა: ${pkg.durationDays} დღე`
                            : "კატალოგში ვადა მითითებული არაა"}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block rounded-xl bg-background/80 px-2.5 py-1 text-sm font-bold tabular-nums text-foreground ring-1 ring-border/60">
                          ₾{priceAfterDiscount(pkg.priceGel, pkg.discountPercent)}
                        </span>
                        {hasPackageDiscount(pkg.priceGel, pkg.discountPercent) ? (
                          <span className="mt-0.5 block text-[10px] text-muted-foreground tabular-nums">
                            <span className="line-through">₾{pkg.priceGel}</span>
                            {" · −"}
                            {pkg.discountPercent}%
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-primary" aria-hidden />
            <h3 className="text-sm font-semibold tracking-tight">ვადა</h3>
          </div>

          <label
            className={cn(
              "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 transition-colors",
              unlimited
                ? "border-violet-500/40 bg-violet-500/10"
                : "border-border/70 bg-card/50 hover:border-violet-500/25",
            )}
          >
            <span className="flex min-w-0 items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                  unlimited
                    ? "bg-violet-500/20 text-violet-700 dark:text-violet-300"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Infinity className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  უსასრული ვადა
                </span>
                <span className="block text-xs text-muted-foreground">
                  სანამ ხელით არ გააუქმებ
                </span>
              </span>
            </span>
            <Switch checked={unlimited} onCheckedChange={setUnlimited} />
          </label>

          {!unlimited ? (
            <div className="space-y-3 rounded-2xl border border-border/70 bg-card/40 p-4">
              <div className="flex flex-wrap gap-2">
                {DAY_PRESETS.map((days) => {
                  const active = durationDays === String(days);
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDurationDays(String(days))}
                      className={cn(
                        "rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ring-1",
                        active
                          ? "bg-primary text-primary-foreground ring-primary"
                          : "bg-background text-muted-foreground ring-border/70 hover:text-foreground",
                      )}
                    >
                      {days} დღე
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                <Label htmlFor="grant-days" className="text-xs font-semibold">
                  ან შეიყვანე დღეების რაოდენობა
                </Label>
                <Input
                  id="grant-days"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="h-11 rounded-xl"
                />
                {!daysValid ? (
                  <p className="text-xs text-destructive">
                    შეიყვანე მთელი რიცხვი ≥ 1
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    უფასო წვდომა {parsedDays} დღით
                    {selectedPackage ? ` · ${selectedPackage.name}` : ""}
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </section>

        <section className="space-y-2">
          <Label htmlFor="grant-reason" className="text-sm font-semibold">
            მიზეზი{" "}
            <span className="font-normal text-muted-foreground">
              (არასავალდებულო)
            </span>
          </Label>
          <Textarea
            id="grant-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="მაგ. პარტნიორი / პილოტი / კომპენსაცია"
            className="min-h-22 resize-none rounded-2xl"
            maxLength={500}
          />
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" aria-hidden />
              <h3 className="text-sm font-semibold tracking-tight">
                მიმდინარე წვდომები
              </h3>
            </div>
            {activeRows.length > 0 ? (
              <Badge
                variant="outline"
                className="rounded-md px-2 text-[10px] font-bold tabular-nums"
              >
                {activeRows.length}
              </Badge>
            ) : null}
          </div>

          {entitlements.isLoading ? (
            <p className="flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/20 px-4 py-5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              იტვირთება...
            </p>
          ) : activeRows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/70 bg-muted/15 px-4 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground">
                <UserRound className="size-5" aria-hidden />
              </div>
              <p className="text-sm font-medium text-foreground">
                აქტიური პაკეტი ჯერ არ აქვს
              </p>
              <p className="max-w-xs text-xs text-muted-foreground">
                მინიჭების შემდეგ აქ გამოჩნდება პაკეტი და ვადა.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {activeRows.map((row) => {
                const expired =
                  row.expiresAt != null &&
                  new Date(row.expiresAt).getTime() <= nowMs;
                return (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card/70 px-4 py-3.5 shadow-sm"
                  >
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl",
                        expired
                          ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          : "bg-primary/12 text-primary",
                      )}
                    >
                      <Package className="size-4.5" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1 basis-40">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">
                          {row.service.name}
                        </p>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-lg px-2 py-0.5 text-[10px] font-bold",
                            expired
                              ? "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200",
                          )}
                        >
                          {expired ? "ვადაგასული" : "აქტიური"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(row.startsAt)} → {formatDate(row.expiresAt)}
                        {row.isFree ? " · უფასო" : ""}
                        {row.source === "PAYMENT" ? " · გადახდა" : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="ml-auto h-9 shrink-0 rounded-xl border-destructive/25 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                      disabled={revoke.isPending}
                      onClick={() => {
                        setPendingRevoke(row);
                        setRevokeOpen(true);
                      }}
                    >
                      <Ban className="size-3.5" aria-hidden />
                      გაუქმება
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <DialogFooter className="mx-0 mb-0 shrink-0 flex-col gap-3 rounded-none border-t border-white/10 bg-background/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="order-2 w-full text-center text-xs text-muted-foreground sm:order-1 sm:w-auto sm:text-left">
          {unlimited
            ? "უსასრული უფასო წვდომა"
            : daysValid
              ? `${parsedDays} დღე · უფასოდ`
              : "ვადა არასწორია"}
        </p>
        <div className="order-1 flex w-full flex-col-reverse gap-2 sm:order-2 sm:w-auto sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl sm:w-auto"
            disabled={grant.isPending}
            onClick={onClose}
          >
            დახურვა
          </Button>
          <Button
            type="button"
            className="h-11 w-full min-w-[9.5rem] rounded-xl shadow-md shadow-primary/20 sm:w-auto"
            disabled={!canSubmit}
            onClick={() => {
              if (!canSubmit) return;
              void grant
                .mutateAsync({
                  serviceId: selectedServiceId,
                  isFree: true,
                  durationDays: unlimited ? null : parsedDays,
                  expiresAt: unlimited ? null : undefined,
                  reason: reason.trim() || undefined,
                })
                .then(() => onClose());
            }}
          >
            {grant.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Gift className="size-4" aria-hidden />
            )}
            მინიჭება
          </Button>
        </div>
      </DialogFooter>

      <RevokeEntitlementDialog
        open={revokeOpen}
        onOpenChange={(next) => {
          if (!revoke.isPending) setRevokeOpen(next);
        }}
        entitlement={pendingRevoke}
        user={user}
        isPending={revoke.isPending}
        onConfirm={() => {
          if (!pendingRevoke || revoke.isPending) return;
          revoke.mutate(pendingRevoke.id, {
            onSuccess: () => setRevokeOpen(false),
          });
        }}
      />
    </>
  );
}

function RevokeEntitlementDialog({
  open,
  onOpenChange,
  entitlement,
  user,
  isPending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entitlement: AdminInstructorEntitlement | null;
  user: AdminUser;
  isPending: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        forceBackdrop
        className="!max-w-none flex max-h-[calc(100dvh-1.5rem)] w-[min(26rem,calc(100vw-1.5rem))] flex-col gap-0 overflow-x-hidden overflow-y-auto *:shrink-0 rounded-2xl border border-white/15 bg-surface-low p-0 shadow-2xl ring-1 ring-white/10 sm:!max-w-none"
      >
        <div className="border-b border-border/60 bg-linear-to-b from-destructive/10 to-transparent px-6 pt-8 pb-6 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl border border-destructive/25 bg-destructive/10 text-destructive">
            <Ban className="size-6" aria-hidden />
          </div>
          <AlertDialogHeader className="place-items-center gap-2 text-center sm:group-data-[size=default]/alert-dialog-content:place-items-center sm:group-data-[size=default]/alert-dialog-content:text-center">
            <AlertDialogTitle className="text-xl font-semibold tracking-tight">
              წვდომის გაუქმება
            </AlertDialogTitle>
            <AlertDialogDescription className="max-w-xs text-sm leading-relaxed text-pretty">
              ნამდვილად გინდა ამ პაკეტის წვდომის გაუქმება ინსტრუქტორისთვის?
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <div className="space-y-4 px-6 py-5">
          {entitlement ? (
            <div className="space-y-3 rounded-2xl border border-border/70 bg-card/70 p-4 text-left">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold tracking-wide text-muted-foreground">
                  პაკეტი
                </p>
                <p className="text-base leading-snug font-semibold tracking-tight wrap-break-word">
                  {entitlement.service.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(entitlement.startsAt)} →{" "}
                  {formatDate(entitlement.expiresAt)}
                  {entitlement.isFree ? " · უფასო" : ""}
                  {entitlement.source === "PAYMENT" ? " · გადახდა" : ""}
                </p>
              </div>
              <div className="space-y-0.5 border-t border-border/60 pt-3">
                <p className="truncate text-sm font-medium text-foreground">
                  {user.fullName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
          ) : null}

          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            დადასტურების შემდეგ წვდომა მაშინვე მოიხსნება.
          </p>
        </div>

        <AlertDialogFooter className="mx-0 mb-0 grid shrink-0 grid-cols-1 gap-2 rounded-none rounded-b-2xl border-t border-border/60 bg-background/50 px-6 py-4 sm:grid-cols-2">
          <AlertDialogCancel
            disabled={isPending}
            className="h-11 w-full rounded-xl"
          >
            უკან
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            className="h-11 w-full rounded-xl shadow-md shadow-destructive/20"
            disabled={isPending || !entitlement}
            onClick={onConfirm}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                უქმდება…
              </>
            ) : (
              "დიახ, გაუქმება"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
