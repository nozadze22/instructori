"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleHelp,
  Clock3,
  CreditCard,
  Headphones,
  Mail,
  MessageSquareText,
  Package,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { useQueryState } from "nuqs";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { useGetProfile } from "@/features/profile/hooks/profile";
import {
  instructorSupportNeedsPaymentReference,
  type InstructorSupportCategory,
} from "@/features/support/api/support";
import { useCreateInstructorSupport } from "@/features/support/hooks/instructor-support";
import {
  instructorSupportSchema,
  type InstructorSupportSchema,
} from "@/features/support/schemas/instructor-support.schema";
import { searchParams } from "@/lib/search-params";
import { APP_BRAND_NAME_LATIN } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const nuqsOpts = { history: "replace", shallow: true } as const;

const CATEGORY_OPTIONS: {
  value: InstructorSupportCategory;
  label: string;
  hint: string;
}[] = [
  {
    value: "double_charge",
    label: "ორმაგი ჩამოჭრა",
    hint: "ერთი პაკეტისთვის ორჯერ ჩამოგეჭრათ",
  },
  {
    value: "package_not_active",
    label: "გადახდა გავიდა, პაკეტი არა",
    hint: "ბანკში წარმატებულია, მაგრამ ანგარიში არ გააქტიურდა",
  },
  {
    value: "refund",
    label: "თანხის დაბრუნება",
    hint: "დაბრუნების ან 14-დღიანი უარის თქმის მოთხოვნა",
  },
  {
    value: "subscription",
    label: "გამოწერა / ავტომატური ჩამოჭრა",
    hint: "გაუქმება, შეცდომითი განახლება",
  },
  {
    value: "technical",
    label: "ტექნიკური პრობლემა",
    hint: "საიტი, შესვლა, გადახდის გვერდი",
  },
  { value: "other", label: "სხვა", hint: "სხვა საკითხი გადახდასთან ან პაკეტთან" },
];

function categoryOption(value: InstructorSupportCategory) {
  return CATEGORY_OPTIONS.find((o) => o.value === value) ?? CATEGORY_OPTIONS[0];
}

export function InstructorSupportPage() {
  const [urlCategory, setUrlCategory] = useQueryState(
    "category",
    searchParams.supportCategory.withOptions(nuqsOpts),
  );
  const [urlRef, setUrlRef] = useQueryState(
    "ref",
    searchParams.supportRef.withOptions(nuqsOpts),
  );

  const { data: me, isLoading: meLoading } = useGetMe();
  const { data: profile, isLoading: profileLoading } = useGetProfile({
    enabled: !!me,
  });
  const { mutateAsync: submit, isPending } = useCreateInstructorSupport();
  const [submitted, setSubmitted] = useState(false);

  const defaultValues = useMemo<InstructorSupportSchema>(
    () => ({
      category: urlCategory,
      paymentReference: urlRef.trim(),
      message: "",
    }),
    [urlCategory, urlRef],
  );

  const form = useForm<InstructorSupportSchema>({
    resolver: zodResolver(instructorSupportSchema),
    defaultValues,
    mode: "onSubmit",
  });

  useEffect(() => {
    form.reset({
      category: urlCategory,
      paymentReference: urlRef.trim(),
      message: form.getValues("message"),
    });
  }, [urlCategory, urlRef, form]);

  const pickCategory = useCallback(
    (value: InstructorSupportCategory) => {
      void setUrlCategory(value);
      form.setValue("category", value, { shouldValidate: true });
      if (!instructorSupportNeedsPaymentReference(value)) {
        form.setValue("paymentReference", "", { shouldValidate: true });
        form.clearErrors("paymentReference");
        if (urlRef) void setUrlRef(null);
      }
      setSubmitted(false);
    },
    [form, setUrlCategory, setUrlRef, urlRef],
  );

  const onSubmit = async (values: InstructorSupportSchema) => {
    const paymentReference = instructorSupportNeedsPaymentReference(
      values.category,
    )
      ? values.paymentReference.trim()
      : "";
    await submit({
      category: values.category,
      message: values.message.trim(),
      paymentReference,
    });
    form.reset({ ...defaultValues, message: "" });
    setSubmitted(true);
  };

  const displayName = me?.fullName?.trim() || "—";
  const displayEmail = me?.email?.trim() || "—";
  const displayPhone = profile?.phone?.trim() || "პროფილში არ არის მითითებული";
  const loadingIdentity = meLoading || profileLoading;
  const selectedCategory = useWatch({
    control: form.control,
    name: "category",
  });
  const showPaymentReference =
    instructorSupportNeedsPaymentReference(selectedCategory);

  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-primary/15 via-primary/5 to-transparent"
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-0.5 pb-14 pt-10 md:px-6 md:pb-20 md:pt-14">
        <header className="mb-10 text-center md:mb-12 md:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
            <Headphones className="size-3.5" aria-hidden />
            {APP_BRAND_NAME_LATIN} · Support
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl lg:text-[2.5rem]">
            გადახდა და პაკეტი
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground md:mx-0">
            მოგვწერე თუ ორმაგი ჩამოჭრა, პაკეტის არაგააქტიურება ან გამოწერასთან
            დაკავშირებული პრობლემა გაქვს. პასუხს მიიღებ ელფოსტაზე ან ტელეფონზე.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
            <SupportPill icon={Clock3} text="პასუხი 1 სამუშაო დღეში" />
            <SupportPill icon={ShieldCheck} text="მონაცემები დაცულია" />
          </ul>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <aside className="space-y-4 lg:pt-2">
            <div className="rounded-2xl border border-white/10 bg-card/80 p-5 shadow-lg shadow-black/5 backdrop-blur-sm">
              <h2 className="text-sm font-semibold text-foreground">
                აირჩიე თემა
              </h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {CATEGORY_OPTIONS.map((item) => {
                  const active = selectedCategory === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => pickCategory(item.value)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left text-sm transition-all",
                        active
                          ? "border-primary/45 bg-primary/12 ring-1 ring-primary/25"
                          : "border-border/60 bg-muted/20 hover:border-primary/30 hover:bg-muted/40",
                      )}
                    >
                      <span className="font-semibold text-foreground">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-primary/25 bg-primary/5 p-5 text-sm">
              <p className="flex items-start gap-2 font-semibold text-foreground">
                <CircleHelp className="mt-0.5 size-4 shrink-0 text-primary" />
                სწრაფი ბმულები
              </p>
              <ul className="mt-3 space-y-2 text-muted-foreground">
                <li>
                  <Link
                    href="/my-package"
                    className="font-medium text-primary hover:underline"
                  >
                    ჩემი პაკეტი
                  </Link>
                </li>
                <li>
                  <Link
                    href="/my-invoices"
                    className="font-medium text-primary hover:underline"
                  >
                    ინვოისები
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund"
                    className="font-medium text-primary hover:underline"
                  >
                    დაბრუნების პოლიტიკა
                  </Link>
                </li>
              </ul>
            </div>
          </aside>

          <section className="glass overflow-hidden rounded-[1.75rem] border border-white/12 shadow-[0_24px_60px_rgb(0_0_0/12%)] ring-1 ring-white/10">
            <div className="border-b border-white/10 bg-linear-to-r from-primary/10 via-transparent to-sky-500/10 px-2 py-5 md:px-8">
              <h2 className="text-lg font-bold text-foreground">
                ახალი მოთხოვნა
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                სახელი, ელფოსტა და ტელეფონი ანგარიშიდან — დაგვიწერე მხოლოდ
                აღწერა.
              </p>
            </div>

          {submitted ? (
            <MotionSuccess onNew={() => setSubmitted(false)} />
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6 px-2 py-6 md:px-8"
                noValidate
              >
                <dl className="grid grid-cols-1 gap-0.5 rounded-xl border border-white/10 bg-surface-lowest/50 p-4 text-sm sm:grid-cols-3 sm:gap-3">
                  <IdentityRow
                    icon={User}
                    label="სახელი"
                    value={displayName}
                    loading={loadingIdentity}
                  />
                  <IdentityRow
                    icon={Mail}
                    label="ელფოსტა"
                    value={displayEmail}
                    loading={loadingIdentity}
                  />
                  <IdentityRow
                    icon={Phone}
                    label="ტელეფონი"
                    value={displayPhone}
                    loading={loadingIdentity}
                    action={
                      !profile?.phone?.trim() ? (
                        <Link
                          href="/profile/settings"
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          დაამატე პროფილში
                        </Link>
                      ) : null
                    }
                  />
                </dl>

                <Field data-invalid={!!form.formState.errors.category}>
                  <FieldLabel className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    პრობლემის ტიპი
                  </FieldLabel>
                  <FieldContent>
                    <div className="hidden lg:block">
                      <SelectedCategoryCard category={selectedCategory} />
                    </div>
                    <div className="lg:hidden">
                      <CategorySelect
                        value={selectedCategory}
                        onChange={pickCategory}
                      />
                    </div>
                    <FieldError errors={[form.formState.errors.category]} />
                  </FieldContent>
                </Field>

                {showPaymentReference ? (
                  <Field
                    data-invalid={!!form.formState.errors.paymentReference}
                  >
                    <FieldLabel
                      htmlFor="paymentReference"
                      className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                      ინვოისის ნომერი{" "}
                      <span className="text-destructive" aria-hidden>
                        *
                      </span>
                    </FieldLabel>
                    <FieldContent>
                      <IconInput
                        id="paymentReference"
                        icon={CreditCard}
                        placeholder="მაგ. INV-2026-00042"
                        required
                        aria-required
                        {...form.register("paymentReference", {
                          onChange: (e) => {
                            const v = e.target.value;
                            void setUrlRef(v.trim() ? v : null);
                          },
                        })}
                      />
                      <FieldDescription>
                        იხილე „ინვოისები“ — იქ ნომერი ზუსტად ასეა ჩაწერილი.
                        თუ გადახდა ჯერ არ გაქვს დადასტურებული, მიუთითე
                        ბანკის ტრანზაქციის ID.
                      </FieldDescription>
                      <FieldError
                        errors={[form.formState.errors.paymentReference]}
                      />
                    </FieldContent>
                  </Field>
                ) : null}

                <Field data-invalid={!!form.formState.errors.message}>
                  <FieldLabel
                    htmlFor="support-message"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    რა მოხდა?
                  </FieldLabel>
                  <FieldContent>
                    <div className="relative">
                      <MessageSquareText
                        className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
                        aria-hidden
                      />
                      <Textarea
                        id="support-message"
                        rows={6}
                        placeholder="მაგალითად: 12 დეკემბერს ერთხელ გადავიხადე პაკეტისთვის, მაგრამ ბალანსიდან ორჯერ ჩამოიჭრა ერთი და იმავე თანხა…"
                        className="min-h-[10rem] resize-none rounded-xl border-border/60 bg-background pt-3 pl-10"
                        {...form.register("message")}
                      />
                    </div>
                    <FieldError errors={[form.formState.errors.message]} />
                  </FieldContent>
                </Field>

                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full rounded-xl text-base font-semibold shadow-lg shadow-primary/20"
                  disabled={isPending || !me}
                >
                  მოთხოვნის გაგზავნა
                  <Send className="ml-2 size-4" aria-hidden />
                </Button>
              </form>
            </Form>
          )}
          </section>
        </div>
      </div>
    </div>
  );
}

function SelectedCategoryCard({
  category,
}: {
  category: InstructorSupportCategory;
}) {
  const opt = categoryOption(category);
  return (
    <div className="rounded-xl border border-primary/25 bg-primary/8 px-4 py-3.5">
      <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
        არჩეული თემა
      </p>
      <p className="mt-1 font-semibold text-foreground">{opt.label}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{opt.hint}</p>
    </div>
  );
}

function CategorySelect({
  value,
  onChange,
}: {
  value: InstructorSupportCategory;
  onChange: (value: InstructorSupportCategory) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (v) onChange(v as InstructorSupportCategory);
      }}
    >
      <SelectTrigger
        size="default"
        className="h-auto min-h-12 w-full max-w-none rounded-xl border-white/12 bg-surface-lowest/90 px-3.5 py-3 text-left shadow-sm focus-visible:border-primary/40"
      >
        <SelectValue placeholder="აირჩიე თემა" />
      </SelectTrigger>
      <SelectContent className="max-w-[min(100vw-2rem,28rem)] p-1.5">
        {CATEGORY_OPTIONS.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            label={opt.label}
            className="items-start py-2.5"
          >
            <span className="flex flex-col gap-0.5 pr-2">
              <span className="font-medium text-foreground">{opt.label}</span>
              <span className="text-xs leading-snug font-normal text-muted-foreground">
                {opt.hint}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SupportPill({
  icon: Icon,
  text,
}: {
  icon: typeof Clock3;
  text: string;
}) {
  return (
    <li className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
      <Icon className="size-3.5 text-primary" aria-hidden />
      {text}
    </li>
  );
}

function IdentityRow({
  icon: Icon,
  label,
  value,
  loading,
  action,
}: {
  icon: typeof User;
  label: string;
  value: string;
  loading?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <dd
          className={cn(
            "mt-0.5 font-medium text-foreground break-words",
            loading && "animate-pulse text-muted-foreground",
          )}
        >
          {loading ? "იტვირთება…" : value}
        </dd>
        {action ? <div className="mt-1">{action}</div> : null}
      </div>
    </div>
  );
}

function IconInput({
  icon: Icon,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { icon: typeof CreditCard }) {
  return (
    <div className="relative">
      <Icon
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        className={cn("h-12 rounded-xl pl-10", className)}
        {...props}
      />
    </div>
  );
}

function MotionSuccess({ onNew }: { onNew: () => void }) {
  return (
    <div className="px-2 py-12 text-center md:px-8 md:py-16">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
        <Package className="size-7" aria-hidden />
      </div>
      <h3 className="mt-5 text-xl font-bold text-foreground">
        მოთხოვნა მიღებულია
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        განვიხილავთ და დაგიკავშირდებით თქვენს ანგარიშის ელფოსტაზე ან ტელეფონზე.
        ჩვეულებრივ 1 სამუშაო დღის განმავლობაში.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={onNew}
        >
          <RefreshCw className="mr-2 size-4" aria-hidden />
          ახალი მოთხოვნა
        </Button>
        <Button
          type="button"
          className="rounded-xl"
          render={<Link href="/my-package" />}
        >
          ჩემი პაკეტი
        </Button>
      </div>
    </div>
  );
}