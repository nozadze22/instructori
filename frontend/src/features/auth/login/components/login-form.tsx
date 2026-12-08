"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail, Gauge } from "lucide-react";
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
import {
  defaultLoginValues,
  loginSchema,
  type LoginSchema,
} from "@/features/auth/login/schema/login.schema";
import { defaultPathForUser, safeNextPath } from "@/lib/post-auth-path";
import { APP_BRAND_NAME, APP_BRAND_NAME_LATIN } from "@/lib/site-config";
import { useTurnstileSubmit } from "@/hooks/use-turnstile-submit";
import { useGetMe, useLogin } from "../hooks/login";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionReplaced =
    searchParams.get("reason") === "session_replaced";
  const accountDeactivated =
    searchParams.get("reason") === "deactivated";
  const {
    data: me,
    isLoading: isMeLoading,
    isSuccess,
    isError: isMeError,
  } = useGetMe();
  const { mutate: login, isPending } = useLogin();
  const {
    TurnstileField,
    turnstileProps,
    turnstileToken,
    submitBlocked,
    ensureTurnstileToken,
    resetTurnstile,
  } = useTurnstileSubmit();
  const form = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: defaultLoginValues,
    mode: "onSubmit",
  });

  useEffect(() => {
    if (isMeLoading || isMeError || !isSuccess || !me) return;
    const next =
      safeNextPath(searchParams.get("next")) ??
      safeNextPath(searchParams.get("redirect")) ??
      defaultPathForUser(me);
    router.replace(next);
  }, [isMeError, isMeLoading, isSuccess, me, router, searchParams]);

  const onSubmit = async (values: LoginSchema) => {
    if (!ensureTurnstileToken()) return;
    login(
      { ...values, turnstileToken: turnstileToken ?? undefined },
      { onError: resetTurnstile },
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
          {sessionReplaced ? (
            <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-100">
              ამ ანგარიშით სხვა მოწყობილობიდან შესვლა მოხდა. აქედან გამოსავალი
              სესია გაუქმდა — ხელახლა შედი, თუ აქ გინდა გაგრძელება.
            </div>
          ) : null}
          {accountDeactivated ? (
            <div className="mb-6 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm leading-6 text-primary">
              ანგარიში დევაქტივირებული იყო. ხელახალი შესვლით ის ხელახლა
              გააქტიურდება.
            </div>
          ) : null}

          <div className="mb-8 flex flex-col items-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
              <Gauge className="size-6 text-on-primary-container" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {APP_BRAND_NAME_LATIN}
            </h1>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              {APP_BRAND_NAME} · მართვის გამოცდის მომზადება
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
              noValidate
            >
              <FieldGroup className="space-y-6">
                <Field data-invalid={!!form.formState.errors.email}>
                  <FieldLabel
                    htmlFor="email"
                    className="ml-1 text-muted-foreground"
                  >
                    ელფოსტა
                  </FieldLabel>
                  <FieldContent>
                    <div className="relative">
                      <Mail className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="name@example.com"
                        className="h-12 rounded-lg border-white/10 bg-surface-lowest pl-11 focus-visible:border-primary focus-visible:ring-primary/30"
                        {...form.register("email")}
                      />
                    </div>
                    <FieldError errors={[form.formState.errors.email]} />
                  </FieldContent>
                </Field>

                <Field data-invalid={!!form.formState.errors.password}>
                  <div className="flex items-center justify-between px-1">
                    <FieldLabel
                      htmlFor="password"
                      className="text-muted-foreground"
                    >
                      პაროლი
                    </FieldLabel>
                    <Link
                      href="#"
                      className="text-xs font-semibold text-primary transition-colors hover:text-primary-container"
                    >
                      დაგავიწყდა?
                    </Link>
                  </div>
                  <FieldContent>
                    <div className="relative">
                      <Lock className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        className="h-12 rounded-lg border-white/10 bg-surface-lowest pl-11 focus-visible:border-primary focus-visible:ring-primary/30"
                        {...form.register("password")}
                      />
                    </div>
                    <FieldError errors={[form.formState.errors.password]} />
                  </FieldContent>
                </Field>
              </FieldGroup>

              <TurnstileField {...turnstileProps} />

              <Button
                type="submit"
                className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 hover:text-primary-foreground active:scale-[0.98]"
                disabled={isPending || submitBlocked}
              >
                შესვლა
              </Button>
            </form>
          </Form>

          <div className="mt-8 space-y-2 text-center">
            <p className="text-base text-muted-foreground">
              ახალი მომხმარებელი?{" "}
              <Link
                href="/register"
                className="font-semibold text-primary underline-offset-4 transition-all hover:underline"
              >
                რეგისტრაცია
              </Link>
            </p>
            <p className="text-xs text-muted-foreground">
              ელფოსტა ვერ დაადასტურე?{" "}
              <Link
                href="/register/check-email"
                className="font-semibold text-primary hover:underline"
              >
                დახმარება
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
