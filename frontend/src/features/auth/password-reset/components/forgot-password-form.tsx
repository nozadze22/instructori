"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Gauge, Mail } from "lucide-react";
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
import { useForgotPassword } from "../hooks/password-reset";
import {
  defaultForgotPasswordValues,
  forgotPasswordSchema,
  type ForgotPasswordSchema,
} from "../schema/password-reset.schema";

export function ForgotPasswordForm() {
  const [sentForEmail, setSentForEmail] = useState<string | null>(null);
  const { mutate: requestReset, isPending } = useForgotPassword();
  const {
    TurnstileField,
    turnstileProps,
    turnstileToken,
    submitBlocked,
    ensureTurnstileToken,
    resetTurnstile,
  } = useTurnstileSubmit();

  const form = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: defaultForgotPasswordValues,
    mode: "onSubmit",
  });

  const onSubmit = (values: ForgotPasswordSchema) => {
    if (!ensureTurnstileToken()) return;
    const email = values.email.trim();
    requestReset(
      { email, turnstileToken: turnstileToken ?? undefined },
      {
        onSuccess: () => setSentForEmail(email),
        onError: resetTurnstile,
      },
    );
  };

  return (
    <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] size-[40%] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute right-[5%] bottom-[-5%] size-[35%] rounded-full bg-secondary/5 blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="glass-card rounded-[20px] p-8 shadow-2xl">
          <div className="mb-8 flex flex-col items-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
              <Gauge className="size-6 text-on-primary-container" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {sentForEmail ? "შეამოწმე ელფოსტა" : "პაროლის აღდგენა"}
            </h1>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              {sentForEmail ? (
                <>
                  თუ ანგარიში არსებობს მისამართზე{" "}
                  <span className="font-semibold text-foreground">
                    {sentForEmail}
                  </span>
                  , გამოგიგზავნეთ აღდგენის ბმული.
                </>
              ) : (
                <>
                  {APP_BRAND_NAME_LATIN} · {APP_BRAND_NAME} — მიუთითე რეგისტრაციის
                  ელფოსტა.
                </>
              )}
            </p>
          </div>

          {sentForEmail ? (
            <div className="space-y-6 text-center">
              <p className="text-sm leading-relaxed text-muted-foreground">
                ბმული მოკლე ვადით მოქმედებს. თუ წერილი არ მოვიდა, შეამოწმე სპამი
                ან სცადე ხელახლა.
              </p>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl border-white/10"
                onClick={() => {
                  setSentForEmail(null);
                  form.reset();
                  resetTurnstile();
                }}
              >
                სხვა ელფოსტით ცდა
              </Button>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                <ArrowLeft className="size-4" aria-hidden />
                შესვლაზე დაბრუნება
              </Link>
            </div>
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
                noValidate
              >
                <FieldGroup className="space-y-6">
                  <Field data-invalid={!!form.formState.errors.email}>
                    <FieldLabel
                      htmlFor="forgot-email"
                      className="ml-1 text-muted-foreground"
                    >
                      ელფოსტა
                    </FieldLabel>
                    <FieldContent>
                      <div className="relative">
                        <Mail className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="forgot-email"
                          type="email"
                          autoComplete="email"
                          placeholder="name@example.com"
                          className="h-12 rounded-lg border-white/10 bg-surface-lowest pl-11 focus-visible:border-primary focus-visible:ring-primary/30"
                          {...form.register("email")}
                        />
                      </div>
                      <FieldError errors={[form.formState.errors.email]} />
                    </FieldContent>
                  </Field>

                  <TurnstileField {...turnstileProps} className="p-1" />
                </FieldGroup>

                <Button
                  type="submit"
                  className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90"
                  disabled={isPending || submitBlocked}
                >
                  {isPending ? "იგზავნება…" : "აღდგენის ბმულის გაგზავნა"}
                </Button>
              </form>
            </Form>
          )}

          {!sentForEmail ? (
            <p className="mt-8 text-center text-sm text-muted-foreground">
              გახსენი გაგონება?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:underline"
              >
                შესვლა
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}