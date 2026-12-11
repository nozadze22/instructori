"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Hash,
  Package,
  Pencil,
  Plus,
  PowerOff,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  hasPackageDiscount,
  priceAfterDiscount,
} from "@/features/payments/lib/package-pricing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { AdminPlatformService } from "@/features/admin/api/platform-services";
import {
  useAdminPlatformServices,
  useCreatePlatformService,
  useDeletePlatformService,
  useUpdatePlatformService,
} from "@/features/admin/hooks/platform-services";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
  StatTile,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const SLUG_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

const fieldClass =
  "h-11 rounded-xl border-white/12 bg-surface-lowest/90 px-3.5 shadow-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus-visible:border-primary/45 focus-visible:ring-[3px] focus-visible:ring-primary/15";

const textareaClass =
  "min-h-0 w-full rounded-xl border-white/12 bg-surface-lowest/90 px-3.5 py-3 shadow-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus-visible:border-primary/45 focus-visible:ring-[3px] focus-visible:ring-primary/15 leading-relaxed";

const labelClass =
  "text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase";

function FormSection({
  title,
  description,
  children,
  panel = false,
  className,
  contentClassName,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  panel?: boolean;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section
      className={cn(
        "space-y-3",
        panel &&
          "rounded-2xl border border-white/10 bg-surface-lowest/45 p-4 shadow-sm ring-1 ring-white/6 md:p-5",
        className,
      )}
    >
      <div className="space-y-0.5">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className={cn("space-y-3", contentClassName)}>{children}</div>
    </section>
  );
}

const dialogScrollClass =
  "dialog-panel-scroll popover-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5 [scrollbar-gutter:stable]";

type PackageFormState = {
  slug: string;
  name: string;
  description: string;
  priceGel: string;
  discountPercent: string;
  durationDays: string;
  sortOrder: string;
  isActive: boolean;
};

function emptyForm(): PackageFormState {
  return {
    slug: "",
    name: "",
    description: "",
    priceGel: "0",
    discountPercent: "",
    durationDays: "",
    sortOrder: "0",
    isActive: true,
  };
}

function formFromService(row: AdminPlatformService): PackageFormState {
  return {
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    priceGel: String(row.priceGel),
    discountPercent:
      row.discountPercent == null ? "" : String(row.discountPercent),
    durationDays:
      row.durationDays === null ? "" : String(row.durationDays),
    sortOrder: String(row.sortOrder),
    isActive: row.isActive,
  };
}

function parseOptionalDiscountPercent(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isFinite(n) ? n : null;
}

function parseDurationDays(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isFinite(n) && n >= 1 ? n : null;
}

function formatDuration(days: number | null) {
  if (days === null) return "უვადო";
  return `${days} დღე`;
}

type PackageEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initial?: AdminPlatformService | null;
  instanceKey: number;
};

type PackageEditorDialogContentProps = {
  mode: "create" | "edit";
  initial?: AdminPlatformService | null;
  onOpenChange: (open: boolean) => void;
};

function PackageEditorDialog({
  open,
  onOpenChange,
  mode,
  initial,
  instanceKey,
}: PackageEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <PackageEditorDialogContent
          key={instanceKey}
          mode={mode}
          initial={initial}
          onOpenChange={onOpenChange}
        />
      ) : null}
    </Dialog>
  );
}

function PackageEditorDialogContent({
  mode,
  initial,
  onOpenChange,
}: PackageEditorDialogContentProps) {
  const createMutation = useCreatePlatformService();
  const updateMutation = useUpdatePlatformService();
  const [form, setForm] = useState<PackageFormState>(() =>
    mode === "edit" && initial ? formFromService(initial) : emptyForm(),
  );
  const [slugTouched, setSlugTouched] = useState(() => mode === "edit");

  const pending = createMutation.isPending || updateMutation.isPending;

  const priceGel = Number.parseInt(form.priceGel, 10);
  const discountPercent = parseOptionalDiscountPercent(form.discountPercent);
  const discountValid =
    form.discountPercent.trim() === "" ||
    (discountPercent !== null &&
      discountPercent >= 1 &&
      discountPercent <= 99);
  const sortOrder = Number.parseInt(form.sortOrder, 10);
  const durationDays = parseDurationDays(form.durationDays);
  const slugValid = SLUG_PATTERN.test(form.slug.trim());
  const effectivePrice = Number.isFinite(priceGel)
    ? priceAfterDiscount(priceGel, discountValid ? discountPercent : null)
    : 0;

  const canSubmit =
    form.name.trim().length > 0 &&
    (mode === "edit" || slugValid) &&
    Number.isFinite(priceGel) &&
    priceGel >= 0 &&
    discountValid &&
    Number.isFinite(sortOrder) &&
    (form.durationDays.trim() === "" ||
      (durationDays !== null && durationDays >= 1));

  const handleSubmit = async () => {
    if (!canSubmit || pending) return;

    try {
      if (mode === "create") {
        await createMutation.mutateAsync({
          slug: form.slug.trim().toLowerCase(),
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          priceGel,
          discountPercent,
          durationDays,
          sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
          isActive: form.isActive,
        });
      } else if (initial) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: {
            name: form.name.trim(),
            description: form.description.trim() || null,
            priceGel,
            discountPercent,
            durationDays,
            sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
            isActive: form.isActive,
          },
        });
      }
      onOpenChange(false);
    } catch {
      // toast from mutation hook
    }
  };

  const previewDuration =
    form.durationDays.trim() === ""
      ? "უვადო"
      : durationDays !== null
        ? `${durationDays} დღე`
        : "—";

  return (
      <DialogContent
        showCloseButton
        overlayClassName="bg-black/50 supports-backdrop-filter:backdrop-blur-md"
        className={cn(
          "!max-w-none flex max-h-[96vh] flex-col gap-0 overflow-hidden p-0 sm:!max-w-none",
          "w-[min(52rem,calc(100vw-1.5rem))] rounded-2xl border-white/20 bg-surface-low shadow-2xl ring-1 ring-white/15",
        )}
      >
        <DialogHeader className="shrink-0 space-y-0 border-b border-white/10 bg-linear-to-br from-primary/20 via-primary/6 to-transparent px-6 py-4 md:px-8">
          <div className="flex items-start gap-4 pr-8">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25">
              <Package className="size-6" aria-hidden />
            </div>
            <div className="min-w-0 space-y-1 pt-0.5">
              <DialogTitle className="text-xl font-semibold tracking-tight">
                {mode === "create" ? "ახალი პაკეტი" : "პაკეტის რედაქტირება"}
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                ინსტრუქტორები ხედავენ ამ პაკეტს „პაკეტები და გადახდა“-ზე. slug შეკვეთებში
                უცვლელი რჩება.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div
          className={cn(
            dialogScrollClass,
            "max-h-[calc(96vh-10.25rem)] px-6 py-5 md:px-8 md:py-6",
          )}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-stretch lg:gap-8">
            <div className="order-2 flex flex-col gap-5 lg:order-1 lg:min-h-0">
              <FormSection
                panel
                title="სახელი და კოდი"
                description="სახელი ქართულად; კოდი — მხოლოდ ლათინური ასო, ციფრი და ქვედა ტირე."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="pkg-name" className={labelClass}>
                      სახელი
                    </Label>
                    <Input
                      id="pkg-name"
                      value={form.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setForm((f) => {
                          const next = { ...f, name };
                          if (mode === "create" && !slugTouched && name.trim()) {
                            const auto = name
                              .trim()
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "_")
                              .replace(/^_|_$/g, "")
                              .slice(0, 80);
                            if (auto) next.slug = auto;
                          }
                          return next;
                        });
                      }}
                      placeholder="მაგ. გამორჩეული განთავსება"
                      className={fieldClass}
                    />
                  </div>

                  {mode === "create" ? (
                    <div className="grid gap-2 md:col-span-2">
                      <Label htmlFor="pkg-slug" className={labelClass}>
                        სისტემური კოდი (slug)
                      </Label>
                      <div className="relative">
                        <Hash
                          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden
                        />
                        <Input
                          id="pkg-slug"
                          value={form.slug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setForm((f) => ({ ...f, slug: e.target.value }));
                          }}
                          placeholder="featured_placement"
                          className={cn(fieldClass, "pl-10 font-mono text-sm")}
                          autoComplete="off"
                        />
                      </div>
                      {!slugValid && form.slug.trim() ? (
                        <p className="rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2 text-xs text-destructive">
                          მხოლოდ a-z, 0-9 და _ — მაგალითი:{" "}
                          <span className="font-mono">featured_placement</span>
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          მაგალითები:{" "}
                          <span className="font-mono text-foreground/80">
                            featured_placement
                          </span>
                          ,{" "}
                          <span className="font-mono text-foreground/80">
                            basic_30_days
                          </span>
                        </p>
                      )}
                    </div>
                  ) : initial ? (
                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 px-3.5 py-3 md:col-span-2">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-white/10 bg-surface-lowest/80 text-muted-foreground">
                        <Hash className="size-4" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <p className={labelClass}>სისტემური კოდი</p>
                        <p className="truncate font-mono text-sm">{initial.slug}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </FormSection>

              <FormSection
                panel
                className="flex min-h-[14rem] flex-1 flex-col lg:min-h-0"
                contentClassName="flex min-h-0 flex-1 flex-col"
                title="აღწერა"
                description="რას იღებს ინსტრუქტორი — ეს ტექსტი ჩანს კატალოგის ბარათზე."
              >
                <Textarea
                  id="pkg-description"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="მაგ. პროფილი გამორჩეულ სიაში, უფრო მეტი ხილვადობა..."
                  className={cn(
                    textareaClass,
                    "min-h-[11rem] resize-y lg:min-h-full lg:flex-1",
                  )}
                />
              </FormSection>
            </div>

            <aside className="order-1 space-y-4 lg:order-2">
              <div
                className={cn(
                  "relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-primary/10 via-transparent to-sky-500/8 p-5 shadow-md shadow-primary/8 ring-1 ring-primary/15",
                )}
              >
                <span className="absolute top-4 right-4 z-10 inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-primary uppercase">
                  <Sparkles className="size-3" aria-hidden />
                  გადახედვა
                </span>
                <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-white/15 bg-white/75 text-primary shadow-sm dark:bg-surface-container/90">
                  <Zap className="size-5" aria-hidden />
                </div>
                <h4 className="pr-16 text-lg font-bold tracking-tight text-foreground">
                  {form.name.trim() || "პაკეტის სახელი"}
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {form.description.trim() ||
                    "აღწერა გამოჩნდება ინსტრუქტორის კატალოგის ბარათზე."}
                </p>
                <p className="mt-3 inline-flex w-fit items-center rounded-lg bg-surface-container/80 px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border/60">
                  {previewDuration}
                </p>
                <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/12 pt-4">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      ფასი
                    </p>
                    <p className="flex items-baseline gap-2 tabular-nums">
                      <span className="text-3xl font-extrabold tracking-tight text-foreground">
                        ₾{effectivePrice}
                      </span>
                      {discountPercent != null &&
                      discountValid &&
                      Number.isFinite(priceGel) &&
                      effectivePrice < priceGel ? (
                        <>
                          <span className="text-lg font-semibold text-muted-foreground line-through">
                            ₾{priceGel}
                          </span>
                          <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-xs font-bold text-primary">
                            −{discountPercent}%
                          </span>
                        </>
                      ) : null}
                      <span className="text-sm text-muted-foreground">GEL</span>
                    </p>
                  </div>
                </div>
              </div>

              <FormSection
                panel
                title="ტარიფი, ვადა და კატალოგი"
                description="ფასი + სურვილისამებრ პროცენტული ფასდაკლება (მაგ. 50% → ნახევარი ფასი)."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="pkg-price" className={labelClass}>
                      ფასი (₾)
                    </Label>
                    <div className="relative">
                      <Tag
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                      <Input
                        id="pkg-price"
                        inputMode="numeric"
                        value={form.priceGel}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, priceGel: e.target.value }))
                        }
                        className={cn(
                          fieldClass,
                          "w-full pl-10 font-semibold tabular-nums",
                        )}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pkg-discount" className={labelClass}>
                      ფასდაკლება (%)
                    </Label>
                    <Input
                      id="pkg-discount"
                      inputMode="numeric"
                      value={form.discountPercent}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          discountPercent: e.target.value,
                        }))
                      }
                      placeholder="მაგ. 20 ან 50"
                      className={cn(fieldClass, "tabular-nums")}
                    />
                    {!discountValid ? (
                      <p className="text-[11px] text-destructive">
                        ფასდაკლება 1–99% უნდა იყოს (ან ცარიელი)
                      </p>
                    ) : discountPercent != null &&
                      Number.isFinite(priceGel) ? (
                      <p className="text-[11px] text-muted-foreground">
                        −{discountPercent}% → ჩეკაუთზე ₾{effectivePrice}{" "}
                        (იყო ₾{priceGel})
                      </p>
                    ) : null}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pkg-duration" className={labelClass}>
                      ვადა (დღე)
                    </Label>
                    <div className="relative">
                      <CalendarDays
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                      <Input
                        id="pkg-duration"
                        inputMode="numeric"
                        value={form.durationDays}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            durationDays: e.target.value,
                          }))
                        }
                        placeholder="უვადო"
                        className={cn(fieldClass, "w-full pl-10")}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2 sm:col-span-2 sm:max-w-[11rem]">
                    <Label htmlFor="pkg-sort" className={labelClass}>
                      სორტირება
                    </Label>
                    <Input
                      id="pkg-sort"
                      inputMode="numeric"
                      value={form.sortOrder}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, sortOrder: e.target.value }))
                      }
                      className={cn(fieldClass, "tabular-nums")}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/5 px-3.5 py-3 sm:col-span-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">აქტიური კატალოგში</p>
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        გამორთული პაკეტი ინსტრუქტორებს არ ჩანს
                      </p>
                    </div>
                    <Switch
                      className="shrink-0"
                      checked={form.isActive}
                      onCheckedChange={(checked) =>
                        setForm((f) => ({ ...f, isActive: checked }))
                      }
                    />
                  </div>
                </div>
              </FormSection>
            </aside>
          </div>
        </div>

        <DialogFooter
          className={cn(
            "mx-0 mb-0 shrink-0 gap-3 rounded-none rounded-b-2xl border-t border-white/10 bg-surface-lowest/50 px-6 py-3.5 md:px-8 sm:flex-row sm:justify-end",
          )}
        >
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl border-white/15 bg-transparent px-6 sm:w-auto"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            გაუქმება
          </Button>
          <Button
            type="button"
            className="h-11 w-full rounded-xl px-8 shadow-md shadow-primary/20 sm:w-auto"
            disabled={!canSubmit || pending}
            onClick={handleSubmit}
          >
            {pending ? "ინახება…" : mode === "create" ? "პაკეტის შექმნა" : "შენახვა"}
          </Button>
        </DialogFooter>
      </DialogContent>
  );
}

function PackageDeleteDialog({
  service,
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: {
  service: AdminPlatformService | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={!isPending}
        overlayClassName="bg-black/55 supports-backdrop-filter:backdrop-blur-md"
        className={cn(
          "flex w-[min(26rem,calc(100vw-1.5rem))] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl border border-white/15 bg-surface-low p-0 shadow-2xl ring-1 ring-white/10 sm:max-w-md",
          "[&_[data-slot=dialog-close]]:top-3 [&_[data-slot=dialog-close]]:right-3",
        )}
      >
        <div className="border-b border-white/10 bg-linear-to-b from-destructive/10 to-transparent px-6 pt-8 pb-6 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl border border-destructive/25 bg-destructive/10 text-destructive">
            <Trash2 className="size-6" aria-hidden />
          </div>
          <DialogHeader className="items-center gap-2 text-center">
            <DialogTitle className="text-xl font-semibold tracking-tight">
              პაკეტის წაშლა
            </DialogTitle>
            <DialogDescription className="max-w-xs text-sm leading-relaxed text-pretty">
              შეუქცევადი ქმედებაა. დაადასტურე მხოლოდ თუ ნამდვილად გინდა წაშლა.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-4 px-6 py-5">
          {service ? (
            <div className="rounded-2xl border border-white/12 bg-surface-lowest/70 p-4 text-left ring-1 ring-white/6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    პაკეტი
                  </p>
                  <p className="text-base leading-snug font-semibold tracking-tight wrap-break-word">
                    {service.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {service.slug}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="shrink-0 rounded-lg border-white/15 tabular-nums"
                >
                  ₾{service.priceGel}
                </Badge>
              </div>
            </div>
          ) : null}

          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            კატალოგიდან სამუდამოდ მოიხსნება. ძველი შეკვეთები და ინვოისები არ
            იცვლება.
          </p>

          <p className="rounded-xl border border-amber-500/20 bg-amber-500/6 px-4 py-3 text-center text-xs leading-relaxed text-amber-950 dark:text-amber-100">
            გადახდილი პაკეტის წაშლა შეუძლებელია — გამორთე ნაცვლად.
          </p>
        </div>

        <DialogFooter
          className={cn(
            "mx-0 mb-0 mt-auto grid shrink-0 grid-cols-1 gap-2 rounded-none rounded-b-2xl border-t border-white/10 bg-surface-lowest/45 px-6 py-4 sm:grid-cols-2",
          )}
        >
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl border-white/15 bg-transparent"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            გაუქმება
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="h-11 w-full rounded-xl shadow-md shadow-destructive/20"
            disabled={isPending || !service}
            onClick={onConfirm}
          >
            {isPending ? "იშლება…" : "დიახ, წაშლა"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdminPackagesPage() {
  const { data: packages = [], isLoading, isError } = useAdminPlatformServices();
  const updateActive = useUpdatePlatformService();
  const deletePackage = useDeletePlatformService();
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] =
    useState<AdminPlatformService | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<AdminPlatformService | null>(null);
  const [editorInstanceKey, setEditorInstanceKey] = useState(0);

  const stats = useMemo(() => {
    const active = packages.filter((p) => p.isActive).length;
    return {
      total: packages.length,
      active,
      inactive: packages.length - active,
    };
  }, [packages]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [packages, query]);

  const openCreate = () => {
    setEditorMode("create");
    setEditing(null);
    setEditorInstanceKey((key) => key + 1);
    setEditorOpen(true);
  };

  const openEdit = (row: AdminPlatformService) => {
    setEditorMode("edit");
    setEditing(row);
    setEditorInstanceKey((key) => key + 1);
    setEditorOpen(true);
  };

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<Package className="size-3.5" />}>
            ადმინისტრაცია
          </PageEyebrow>
        }
        title="პაკეტები"
        description="პლატფორმის ფასიანი პაკეტები ინსტრუქტორებისთვის — კატალოგი, ფასი და ვადა. გადახდა ხდება ბანკის გვერდზე."
        actions={
          <Button size="lg" className="h-11 rounded-xl" onClick={openCreate}>
            <Plus className="size-4" />
            ახალი პაკეტი
          </Button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label="სულ პაკეტი"
          value={isLoading ? "—" : stats.total}
          icon={<Package className="size-4" />}
        />
        <StatTile
          label="აქტიური"
          value={isLoading ? "—" : stats.active}
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatTile
          label="გამორთული"
          value={isLoading ? "—" : stats.inactive}
          icon={<PowerOff className="size-4" />}
        />
      </section>

      <ContentPanel bodyClassName="space-y-4">
        <InputGroup className="h-11 w-full rounded-xl border-white/10 bg-surface-lowest/90 shadow-none transition-shadow focus-within:border-primary/50 focus-within:shadow-[0_0_18px_rgb(173_198_255/10%)]">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ძებნა სახელით ან slug-ით..."
            className="h-full"
          />
        </InputGroup>

        <Separator className="bg-white/8" />

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-18 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <Empty className="rounded-2xl border border-dashed border-destructive/25 bg-destructive/5 py-14">
            <EmptyHeader>
              <EmptyMedia
                variant="icon"
                className="size-14 rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive"
              >
                <CreditCard className="size-6" />
              </EmptyMedia>
              <EmptyTitle className="text-lg font-bold tracking-tight">
                პაკეტების ჩატვირთვა ვერ მოხერხდა
              </EmptyTitle>
              <EmptyDescription className="max-w-sm">
                სცადე გვერდის განახლება ან დაბრუნდი ცოტა ხანში.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : filtered.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed border-white/12 bg-surface-lowest/40 py-14">
            <EmptyHeader>
              <EmptyMedia
                variant="icon"
                className="size-14 rounded-2xl border border-primary/20 bg-primary/10 text-primary"
              >
                <Package className="size-6" />
              </EmptyMedia>
              <EmptyTitle className="text-lg font-bold tracking-tight">
                {packages.length === 0
                  ? "პაკეტები ჯერ არ არის"
                  : "შედეგი ვერ მოიძებნა"}
              </EmptyTitle>
              <EmptyDescription className="max-w-sm">
                {packages.length === 0
                  ? "დაამატე პირველი პაკეტი — ინსტრუქტორები დაინახავენ მას /packages გვერდზე."
                  : "შეცვალე ძიების ტექსტი."}
              </EmptyDescription>
            </EmptyHeader>
            {packages.length === 0 ? (
              <Button className="mt-4 rounded-xl" onClick={openCreate}>
                <Plus className="size-4" />
                პაკეტის შექმნა
              </Button>
            ) : null}
          </Empty>
        ) : (
          <div className="overflow-hidden rounded-xl border border-white/8">
            <Table>
              <TableHeader>
                <TableRow className="border-white/8 bg-white/3 hover:bg-white/3">
                  <TableHead className="h-11 px-4 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    პაკეტი
                  </TableHead>
                  <TableHead className="hidden h-11 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase md:table-cell">
                    ფასი
                  </TableHead>
                  <TableHead className="hidden h-11 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:table-cell">
                    ვადა
                  </TableHead>
                  <TableHead className="h-11 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    სტატუსი
                  </TableHead>
                  <TableHead className="h-11 px-4 text-right text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    მოქმედება
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => {
                  const togglePending =
                    updateActive.isPending &&
                    updateActive.variables?.id === row.id &&
                    updateActive.variables.input.isActive !== undefined;
                  const deletePending =
                    deletePackage.isPending && pendingDelete?.id === row.id;

                  return (
                    <TableRow
                      key={row.id}
                      className={cn(
                        "border-white/8 transition-colors hover:bg-white/4",
                        !row.isActive && "opacity-70",
                      )}
                    >
                      <TableCell className="px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl border ring-1 ring-inset transition-colors",
                              row.isActive
                                ? "border-primary/20 bg-linear-to-br from-primary/20 via-primary/10 to-transparent text-primary ring-primary/10"
                                : "border-white/10 bg-white/5 text-muted-foreground ring-white/5",
                            )}
                          >
                            <Package className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold tracking-tight">
                              {row.name}
                            </p>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {row.slug}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground md:hidden">
                              {hasPackageDiscount(
                                row.priceGel,
                                row.discountPercent,
                              )
                                ? `${priceAfterDiscount(row.priceGel, row.discountPercent)} ₾ (−${row.discountPercent}%)`
                                : `${row.priceGel} ₾`}{" "}
                              · {formatDuration(row.durationDays)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden py-3.5 md:table-cell">
                        <span className="inline-flex items-baseline gap-1.5">
                          <span className="inline-flex items-baseline gap-0.5 rounded-lg border border-primary/15 bg-primary/8 px-2.5 py-1 text-sm font-bold text-primary tabular-nums">
                            {priceAfterDiscount(
                              row.priceGel,
                              row.discountPercent,
                            )}
                            <span className="text-xs font-semibold">₾</span>
                          </span>
                          {hasPackageDiscount(
                            row.priceGel,
                            row.discountPercent,
                          ) ? (
                            <>
                              <span className="text-xs font-medium text-muted-foreground line-through tabular-nums">
                                {row.priceGel}₾
                              </span>
                              <span className="text-[10px] font-bold text-primary">
                                −{row.discountPercent}%
                              </span>
                            </>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-sm text-muted-foreground sm:table-cell">
                        {formatDuration(row.durationDays)}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-lg px-2.5 py-0.5 font-semibold",
                            row.isActive
                              ? "border-primary/25 bg-primary/12 text-primary"
                              : "border-white/10 bg-white/5 text-muted-foreground",
                          )}
                        >
                          {row.isActive ? "აქტიური" : "გამორთული"}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Switch
                            checked={row.isActive}
                            disabled={togglePending}
                            aria-label={`${row.name} — ${row.isActive ? "ჩართული" : "გამორთული"}`}
                            onCheckedChange={(checked) =>
                              updateActive.mutate({
                                id: row.id,
                                input: { isActive: checked },
                              })
                            }
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-9 shrink-0 rounded-lg border-white/12 bg-surface-lowest/80 hover:border-primary/30 hover:bg-primary/10 hover:text-primary"
                            aria-label="რედაქტირება"
                            onClick={() => openEdit(row)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-9 shrink-0 rounded-lg border-destructive/25 bg-destructive/5 text-destructive hover:border-destructive/40 hover:bg-destructive/15 hover:text-destructive"
                            aria-label="წაშლა"
                            disabled={deletePending}
                            onClick={() => setPendingDelete(row)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </ContentPanel>

      <PackageEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        mode={editorMode}
        initial={editing}
        instanceKey={editorInstanceKey}
      />

      <PackageDeleteDialog
        service={pendingDelete}
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        isPending={deletePackage.isPending}
        onConfirm={() => {
          if (!pendingDelete) return;
          deletePackage.mutate(pendingDelete.id, {
            onSuccess: () => setPendingDelete(null),
          });
        }}
      />
    </PageFrame>
  );
}