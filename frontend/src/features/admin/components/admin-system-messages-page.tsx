"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  GraduationCap,
  Megaphone,
  Send,
  UserRound,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import type { AdminEmailRecipient } from "@/features/admin/api/admin-emails";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminEmailRecipients } from "@/features/admin/hooks/admin-emails";
import { AdminSystemMessageHistory } from "@/features/admin/components/admin-system-message-history";
import {
  useBroadcastSystemMessage,
  useSystemMessageBroadcasts,
} from "@/features/admin/hooks/system-messages";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  broadcastSystemMessageSchema,
  defaultBroadcastSystemMessageValues,
  type BroadcastSystemMessageSchema,
  type SystemMessageAudience,
} from "@/features/admin/schema/system-message.schema";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import {
  systemMessageCallout,
  systemMessageIconBox,
  systemMessageLabelText,
} from "@/lib/system-message-ui";
import { cn } from "@/lib/utils";

const audienceOptions: {
  value: SystemMessageAudience;
  title: string;
  description: string;
  icon: typeof Users;
}[] = [
  {
    value: "INSTRUCTORS",
    title: "ინსტრუქტორები",
    description: "ინსტრუქტორის ანგარიში",
    icon: GraduationCap,
  },
  {
    value: "USERS",
    title: "სტუდენტები",
    description: "სტუდენტის ანგარიში",
    icon: UserRound,
  },
  {
    value: "ALL",
    title: "ყველა",
    description: "ორივე როლი",
    icon: Users,
  },
];

const audienceSubmitLabel: Record<SystemMessageAudience, string> = {
  INSTRUCTORS: "გაგზავნა ინსტრუქტორებზე",
  USERS: "გაგზავნა სტუდენტებზე",
  ALL: "გაგზავნა ყველაზე",
};

const audienceHint: Record<SystemMessageAudience, string> = {
  INSTRUCTORS: "აქტიური ინსტრუქტორები",
  USERS: "აქტიური სტუდენტები",
  ALL: "ინსტრუქტორები და სტუდენტები",
};

function countForAudience(
  audience: SystemMessageAudience,
  users: AdminEmailRecipient[],
): number {
  if (audience === "INSTRUCTORS") {
    return users.filter((u) => u.role === "INSTRUCTOR").length;
  }
  if (audience === "USERS") {
    return users.filter((u) => u.role === "USER").length;
  }
  return users.length;
}

export function AdminSystemMessagesPage() {
  const [tab, setTab] = useState<"compose" | "history">("compose");
  const historyQuery = useSystemMessageBroadcasts();
  const sentCount = historyQuery.data?.items.length ?? 0;
  const { data: recipientsData, isLoading: recipientsLoading } =
    useAdminEmailRecipients();
  const users = useMemo(() => recipientsData?.users ?? [], [recipientsData?.users]);
  const broadcast = useBroadcastSystemMessage();
  const form = useForm<BroadcastSystemMessageSchema>({
    resolver: zodResolver(broadcastSystemMessageSchema),
    defaultValues: defaultBroadcastSystemMessageValues,
    mode: "onSubmit",
  });

  const title = useWatch({ control: form.control, name: "title" });
  const body = useWatch({ control: form.control, name: "body" });
  const audience = useWatch({ control: form.control, name: "audience" });
  const titleLen = title?.length ?? 0;
  const bodyLen = body?.length ?? 0;
  const recipientCount = useMemo(
    () => countForAudience(audience ?? "INSTRUCTORS", users),
    [audience, users],
  );

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<Megaphone className="size-3.5" aria-hidden />}>
            ადმინისტრაცია
          </PageEyebrow>
        }
        title="სისტემური შეტყობინება"
        description="in-app განცხადება ზარსა და ჩატის „სისტემა“-ში — არჩეული აუდიტორიის მიხედვით."
      />

      <Tabs
        value={tab}
        onValueChange={(value) =>
          setTab(value === "history" ? "history" : "compose")
        }
        className="mx-auto max-w-2xl gap-4"
      >
        <TabsList variant="line" className="w-full justify-start px-1">
          <TabsTrigger value="compose">ახალი გაგზავნა</TabsTrigger>
          <TabsTrigger value="history">
            გაგზავნილი
            {sentCount > 0 ? (
              <Badge variant="secondary" className="ml-2 tabular-nums">
                {sentCount}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose" className="mt-0">
      <ContentPanel className="overflow-hidden p-0">
        <div
          className={cn(
            "flex items-start gap-4 border-b px-5 py-5 sm:px-6",
            systemMessageCallout,
          )}
        >
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm",
              systemMessageIconBox,
            )}
          >
            <Megaphone className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 text-sm leading-relaxed text-muted-foreground">
            <p className={cn("font-semibold", systemMessageLabelText)}>
              როგორ ხედავენ მომხმარებლები
            </p>
            <p className="mt-1">
              თეგი „სისტემური შეტყობინება“ და ყვითელი აქცენტი — ჩვეულებრივი
              შეტყობინებისგან გასანსხვავებლად.
            </p>
          </div>
        </div>

        <Form {...form}>
          <form
            className="px-5 py-6 sm:px-6"
            noValidate
            onSubmit={form.handleSubmit((values) =>
              broadcast.mutate(values, {
                onSuccess: () => {
                  form.reset(defaultBroadcastSystemMessageValues);
                  setTab("history");
                },
              }),
            )}
          >
            <FieldGroup className="space-y-6">
              <Field>
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                  <FieldLabel className="mb-0">მიმღებები</FieldLabel>
                  <Badge
                    variant="secondary"
                    className="tabular-nums font-medium"
                  >
                    {recipientsLoading
                      ? "…"
                      : `${recipientCount.toLocaleString("ka-GE")} მიმღები`}
                  </Badge>
                </div>
                <FieldContent>
                  <div
                    className="grid gap-2.5 sm:grid-cols-3"
                    role="radiogroup"
                    aria-label="მიმღებების აუდიტორია"
                  >
                    {audienceOptions.map((opt) => {
                      const Icon = opt.icon;
                      const active = audience === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            form.setValue("audience", opt.value, {
                              shouldValidate: true,
                            })
                          }
                          className={cn(
                            "group flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-left outline-none transition-all duration-200 sm:gap-3 sm:p-3.5",
                            "select-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                            "active:scale-[0.98]",
                            active
                              ? "border-primary/55 bg-primary/12 shadow-[0_8px_24px_-12px] shadow-primary/25 ring-1 ring-primary/30"
                              : "border-border/80 bg-surface-lowest hover:border-primary/35 hover:bg-primary/[0.04] hover:shadow-sm",
                          )}
                        >
                          <div
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-200",
                              active
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted/90 text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary",
                            )}
                          >
                            <Icon className="size-[1.125rem]" aria-hidden />
                          </div>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <p className="text-sm font-semibold leading-snug tracking-tight text-foreground">
                              {opt.title}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium leading-snug text-muted-foreground">
                              {opt.description}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full transition-opacity",
                              active
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "opacity-0",
                            )}
                            aria-hidden={!active}
                          >
                            <Check
                              className={cn("size-3", !active && "invisible")}
                              strokeWidth={2.5}
                              aria-hidden
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <FieldDescription className="mt-2.5 text-xs">
                    <span className="text-muted-foreground">
                      {audienceHint[audience ?? "INSTRUCTORS"]}
                    </span>
                    <span className="text-muted-foreground/80">
                      {" "}
                      · დაბლოკილი ანგარიშები არ შედის
                    </span>
                  </FieldDescription>
                  <FieldError errors={[form.formState.errors.audience]} />
                </FieldContent>
              </Field>

              <div className="space-y-5 rounded-2xl border border-border/60 bg-surface-lowest/40 p-4 sm:p-5">
                <Field data-invalid={!!form.formState.errors.title}>
                  <FieldLabel htmlFor="system-message-title">სათაური</FieldLabel>
                  <FieldContent>
                    <Input
                      id="system-message-title"
                      placeholder="მაგ. განახლება და ახალი ფუნქციები"
                      maxLength={200}
                      className="h-11 rounded-xl border-border/70 bg-background shadow-xs"
                      {...form.register("title")}
                    />
                    <FieldDescription className="text-right text-[11px] tabular-nums text-muted-foreground">
                      {titleLen}/200
                    </FieldDescription>
                    <FieldError errors={[form.formState.errors.title]} />
                  </FieldContent>
                </Field>

                <Field data-invalid={!!form.formState.errors.body}>
                  <FieldLabel htmlFor="system-message-body">ტექსტი</FieldLabel>
                  <FieldContent>
                    <Textarea
                      id="system-message-body"
                      placeholder="დეტალური აღწერა, რომელიც არჩეულ აუდიტორიას ნახავს..."
                      maxLength={4000}
                      rows={8}
                      className="min-h-[11rem] resize-y rounded-xl border-border/70 bg-background shadow-xs"
                      {...form.register("body")}
                    />
                    <FieldDescription className="text-right text-[11px] tabular-nums text-muted-foreground">
                      {bodyLen}/4000
                    </FieldDescription>
                    <FieldError errors={[form.formState.errors.body]} />
                  </FieldContent>
                </Field>
              </div>
            </FieldGroup>

            <div className="-mx-5 mt-8 flex flex-col gap-4 border-t border-border/60 bg-surface-low/50 px-5 py-5 sm:-mx-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                ზარი და ჩატის ნაკადი „სისტემა“ — ერთდროულად გაიგზავნება.
              </p>
              <Button
                type="submit"
                size="lg"
                className="w-full shrink-0 cursor-pointer gap-2 rounded-xl shadow-md shadow-primary/20 sm:w-auto"
                disabled={broadcast.isPending || recipientCount === 0}
              >
                <Send className="size-4" aria-hidden />
                {broadcast.isPending
                  ? "იგზავნება..."
                  : audienceSubmitLabel[audience ?? "INSTRUCTORS"]}
              </Button>
            </div>
          </form>
        </Form>
      </ContentPanel>
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <AdminSystemMessageHistory embedded />
        </TabsContent>
      </Tabs>
    </PageFrame>
  );
}