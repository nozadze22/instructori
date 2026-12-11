"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Gauge, Lock } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useTurnstileSubmit } from "@/hooks/use-turnstile-submit";
import { APP_BRAND_NAME, APP_BRAND_NAME_LATIN } from "@/lib/site-config";
import { useResetPassword } from "../hooks/password-reset";
import {
  defaultResetPasswordValues,
  resetPasswordSchema,
  type ResetPasswordSchema,
} from "../schema/password-reset.schema";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { mutate: submitReset, isPending } = useResetPassword();
  const {
    TurnstileField,
    turnstileProps,
    turnstileToken,
    submitBlocked,
    ensureTurnstileToken,
    resetTurnstile,
  } = useTurnstileSubmit();

  const form = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: defaultResetPasswordValues,
    mode: "onSubmit",
  });

  const onSubmit = (values: ResetPasswordSchema) => {
    if (!token) return;
    if (!ensureTurnstileToken()) return;
    submitReset(
      {
        token,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
        turnstileToken: turnstileToken ?? undefined,
      },
      { onError: resetTurnstile },
    );
  };

  if (!token) {
    return (
      <AuthShell
        title="ბმული არასწორია"
        description="აღდგენის ბმული ცარიელია ან არასწორი ფორმატისაა."
      >
        <div className="flex flex-col gap-3">
          <Button
            render={<Link href="/forgot-password" />}
            nativeButton={false}
            className="h-11 w-full rounded-xl"
          >
            ახალი ბმულის მოთხოვნა
          </Button>
          <Button
            render={<Link href="/login" />}
            nativeButton={false}
            variant="outline"
            className="h-11 w-full rounded-xl border-white/10"
          >
            შესვლა
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="ახალი პაროლი"
      description={`${APP_BRAND_NAME_LATIN} · ${APP_BRAND_NAME} — მინიმუმ 8 სიმბოლო.`}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <FieldGroup className="space-y-5">
            <Field data-invalid={!!form.formState.errors.newPassword}>
              <FieldLabel
                htmlFor="new-password"
                className="ml-1 text-muted-foreground"
              >
                ახალი პაროლი
              </FieldLabel>
              <FieldContent>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="h-12 rounded-lg border-white/10 bg-surface-lowest pr-11 pl-11 focus-visible:border-primary focus-visible:ring-primary/30"
                    {...form.register("newPassword")}
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                    aria-label={
                      showPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"
                    }
                    onClick={() => setShowPassword((p) => !p)}
                  >
                    {showPassword ? (
                      <EyeOff className="size-5" />
                    ) : (
                      <Eye className="size-5" />
                    )}
                  </button>
                </div>
                <FieldError errors={[form.formState.errors.newPassword]} />
              </FieldContent>
            </Field>

            <Field data-invalid={!!form.formState.errors.confirmPassword}>
              <FieldLabel
                htmlFor="confirm-password"
                className="ml-1 text-muted-foreground"
              >
                გაიმეორე პაროლი
              </FieldLabel>
              <FieldContent>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    className="h-12 rounded-lg border-white/10 bg-surface-lowest pr-11 pl-11 focus-visible:border-primary focus-visible:ring-primary/30"
                    {...form.register("confirmPassword")}
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                    aria-label={
                      showConfirm ? "პაროლის დამალვა" : "პაროლის ჩვენება"
                    }
                    onClick={() => setShowConfirm((p) => !p)}
                  >
                    {showConfirm ? (
                      <EyeOff className="size-5" />
                    ) : (
                      <Eye className="size-5" />
                    )}
                  </button>
                </div>
                <FieldError errors={[form.formState.errors.confirmPassword]} />
              </FieldContent>
            </Field>
          </FieldGroup>

          <TurnstileField {...turnstileProps} className="p-1" />

          <Button
            type="submit"
            className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90"
            disabled={isPending || submitBlocked}
          >
            {isPending ? "ინახება…" : "პაროლის შენახვა"}
          </Button>
        </form>
      </Form>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        ბმული ვადაგასულია?{" "}
        <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
          მოითხოვე ახალი
        </Link>
      </p>
    </AuthShell>
  );
}

function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] size-[40%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute right-[5%] bottom-[-5%] size-[35%] rounded-full bg-secondary/5 blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="glass-card rounded-[20px] p-8 shadow-2xl">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
              <Gauge className="size-6 text-on-primary-container" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}