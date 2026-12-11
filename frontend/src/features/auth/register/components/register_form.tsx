"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  User,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import {
  defaultUserRegistrationValues,
  INSTRUCTOR_CATEGORY_OPTIONS,
  userRegistrationSchema,
  type UserRegistrationSchema,
} from "@/features/auth/user/schema/user-schema";
import { useUserRegistration } from "@/features/auth/user/hooks/user";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useExamCities } from "@/features/routes/hooks/routes";
import { useTurnstileSubmit } from "@/hooks/use-turnstile-submit";
import { APP_BRAND_NAME, APP_BRAND_NAME_LATIN } from "@/lib/site-config";
import { cn } from "@/lib/utils";

// const SOCIAL_PROOF_IMAGES = [
//   "https://lh3.googleusercontent.com/aida-public/AB6AXuANhWYxFnMNbl8QNQEbT98DYl-xeifPXpY0Vqn_q3Lwi_ktmvV6AUAw0EQGayZpbuLiulto4IGhDFUiQ1dL7ZmtpEHrz4DGBDG2yoJPh_Dv8l49IuJfvb6EubNgIMegWQLaQHhPYq0AwOhFyNKwwo7ZNX2IolfxMjo3vrgWOS-rfzJFaFORckq6a9SiiDTYp2NyTgplXdwuum_gp7IbDh1qssfmeW3xiOUvukI98vAhsQqCb4UiwR7ihBA6RGxirjo7rsANG1r8S9hy",
//   "https://lh3.googleusercontent.com/aida-public/AB6AXuBEvElLkoI_lyjiXVMkqa0nZTZs5eUnK-lGpVaoh_CQxvUcVVqajYaXTrUy0ytZ_IpGjCqe-e-97JRNQpDsD-7FvFlHR8IHVfrKedm3E6o5zVq10hKzkcTiG1HI_gOYxb9TIxjars2sh8l2yR1BAhbRqMw9JBaYleKHf5VcBGOY_zbDjEDELvIVWko3R_qs8nNQ3H_QNkCK8Ki1-kDlV9BOaO-D2Wt3uy8umOEb6DkYxnjar58wGbsAfysjLawXFONHS7eozkhmTa_v",
//   "https://lh3.googleusercontent.com/aida-public/AB6AXuCsYCw7bquOjIy6-rIcNHuMRfL_mIg2aO3iLkjkBlhJKbrRlNL4d8Pz5ZvwG4An84MPK-DYEzUnW56r4dugkx_0CkzIO2HT4rVlvhSEmjlKwlY1uQmQ-txWCuEPIdORKEaXE9wbJ4t-IoMptEcwAjkouW96JP-9-K4GIIpbSZK7FR0u8-7qmGiPVcPOPatqNLejUSuJjRKcBkEel75pfzCDhYZ1cjir9NH1En2bnwv7FPt6fe2XV_dk8JOpIIE45CQbDN5oSTAGLTqc",
// ] as const;

const inputGroupClassName =
  "h-12 rounded-xl border-white/10 bg-surface-low shadow-none transition-shadow focus-within:border-primary focus-within:shadow-[0_0_15px_rgb(173_198_255_/_15%)] dark:bg-surface-low";

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  const [cityPopoverOpen, setCityPopoverOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const { mutate: registerUser, isPending } = useUserRegistration();
  const {
    TurnstileField,
    turnstileProps,
    turnstileToken,
    submitBlocked,
    ensureTurnstileToken,
    resetTurnstile,
  } = useTurnstileSubmit();
  const {
    data: examCities,
    isLoading: citiesLoading,
    isError: citiesError,
  } = useExamCities();

  const form = useForm<UserRegistrationSchema>({
    resolver: zodResolver(userRegistrationSchema),
    defaultValues: defaultUserRegistrationValues,
    mode: "onSubmit",
  });

  const registrationRole = useWatch({
    control: form.control,
    name: "registrationRole",
  });
  const hasInstructorCode = useWatch({
    control: form.control,
    name: "hasInstructorCode",
  });
  const isStudentRegistration = registrationRole === "student";
  const selectedCity = useWatch({
    control: form.control,
    name: "city",
  });
  const availableCities = examCities?.map((city) => city.name) ?? [];
  const filteredCities = availableCities.filter((city) =>
    city.toLowerCase().includes(citySearch.trim().toLowerCase()),
  );

  const onSubmit = (data: UserRegistrationSchema) => {
    if (!ensureTurnstileToken()) return;
    registerUser(
      { data, turnstileToken: turnstileToken ?? undefined },
      { onError: resetTurnstile },
    );
  };

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-x-hidden px-4 py-8 md:py-12">
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 bg-linear-to-br from-background via-transparent to-background" />
      </div>

      <div className="relative z-10 grid w-full max-w-container grid-cols-1 items-center gap-6 overflow-hidden lg:grid-cols-12">
        <section className="hidden flex-col justify-between p-8 lg:col-span-5 lg:flex lg:p-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <HardHat className="size-10 fill-primary text-primary" />
              <h1 className="text-3xl font-bold tracking-tight text-primary">
                {APP_BRAND_NAME_LATIN}
              </h1>
            </div>
            <h2 className="mt-8 text-5xl leading-[1.05] font-extrabold tracking-tight text-foreground">
              გზაზე გასვლამდე, <br />
              <span className="text-primary">დაიმშვიდე და იყავი მზად.</span>
            </h2>
            <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
              იპოვე ინსტრუქტორი, გაიმეორე საგამოცდო მარშრუტები და მოემზადე
              პრაქტიკით — ერთ პლატფორმაზე.
            </p>
          </div>

        </section>

        <section className="flex w-full items-center justify-center lg:col-span-7">
          <div className="glass mx-auto w-full max-w-2xl rounded-2xl p-6 shadow-2xl sm:p-9 md:p-12 lg:max-w-[44rem]">
            <div className="mb-8 lg:hidden">
              <div className="mb-6 flex items-center gap-2">
                <HardHat className="size-8 fill-primary text-primary" />
                <span className="text-xl font-bold text-primary">
                  {APP_BRAND_NAME_LATIN}
                </span>
                <span className="sr-only">{APP_BRAND_NAME}</span>
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-3xl font-bold text-foreground">
                ანგარიშის შექმნა
              </h3>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                {isStudentRegistration
                  ? "სტუდენტის ანგარიში — ინსტრუქტორის კოდი სურვილისამებრ, თუ ჯგუფთან უკვე უნდა დაგეკავშიროთ."
                  : "ინსტრუქტორის ანგარიში — პროფილი, მოსწავლეები და პრაქტიკა ერთ სივრცეში."}
              </p>
            </div>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
                noValidate
              >
                <Controller
                  control={form.control}
                  name="registrationRole"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        რეგისტრაციის ტიპი
                      </FieldLabel>
                      <FieldContent>
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-surface-lowest/80 p-1 shadow-inner">
                          <button
                            type="button"
                            className={cn(
                              "h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold transition-all duration-200",
                              field.value === "instructor"
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                                : "text-muted-foreground hover:bg-white/8 hover:text-foreground",
                            )}
                            onClick={() => {
                              field.onChange("instructor");
                              form.setValue("hasInstructorCode", false);
                              form.setValue("instructorCode", "");
                              form.clearErrors("instructorCode");
                            }}
                          >
                            ინსტრუქტორი
                          </button>
                          <button
                            type="button"
                            className={cn(
                              "h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold transition-all duration-200",
                              field.value === "student"
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                                : "text-muted-foreground hover:bg-white/8 hover:text-foreground",
                            )}
                            onClick={() => field.onChange("student")}
                          >
                            სტუდენტი
                          </button>
                        </div>
                        <p className="mt-2 px-1 text-xs text-muted-foreground">
                          {field.value === "student"
                            ? "თუ კოდი გაქვს, შეგიძლია ანგარიში მაშინვე ინსტრუქტორს დაუკავშირო."
                            : "ინსტრუქტორს კოდი არ სჭირდება — სისტემა გიგენერირებს."}
                        </p>
                      </FieldContent>
                    </Field>
                  )}
                />

                <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field data-invalid={!!form.formState.errors.fullName}>
                    <FieldLabel
                      htmlFor="fullName"
                      className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                      სრული სახელი
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className={inputGroupClassName}>
                        <InputGroupAddon>
                          <User />
                        </InputGroupAddon>
                        <InputGroupInput
                          id="fullName"
                          placeholder="გიორგი ბერიძე"
                          autoComplete="name"
                          {...form.register("fullName")}
                        />
                      </InputGroup>
                      <FieldError errors={[form.formState.errors.fullName]} />
                    </FieldContent>
                  </Field>

                  <Field data-invalid={!!form.formState.errors.email}>
                    <FieldLabel
                      htmlFor="email"
                      className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                      ელ-ფოსტა
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className={inputGroupClassName}>
                        <InputGroupAddon>
                          <Mail />
                        </InputGroupAddon>
                        <InputGroupInput
                          id="email"
                          type="email"
                          placeholder="example@mail.com"
                          autoComplete="email"
                          {...form.register("email")}
                        />
                      </InputGroup>
                      <FieldError errors={[form.formState.errors.email]} />
                    </FieldContent>
                  </Field>
                </FieldGroup>

                <Field data-invalid={!!form.formState.errors.phone}>
                  <FieldLabel
                    htmlFor="phone"
                    className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    მობილურის ნომერი
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup className={inputGroupClassName}>
                      <InputGroupAddon>
                        <Phone />
                      </InputGroupAddon>
                      <InputGroupInput
                        id="phone"
                        type="tel"
                        placeholder="+995 5XX XX XX XX"
                        autoComplete="tel"
                        {...form.register("phone")}
                      />
                    </InputGroup>
                    <FieldError errors={[form.formState.errors.phone]} />
                  </FieldContent>
                </Field>

                {!isStudentRegistration ? (
                  <Controller
                    control={form.control}
                    name="city"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={!!fieldState.error}>
                        <FieldLabel
                          htmlFor="registration-city"
                          className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                        >
                          ქალაქი
                        </FieldLabel>
                        <FieldContent>
                          <Popover
                            open={cityPopoverOpen}
                            onOpenChange={setCityPopoverOpen}
                          >
                            <PopoverTrigger
                              render={
                                <Button
                                  id="registration-city"
                                  type="button"
                                  variant="outline"
                                  className={cn(
                                    "h-12 w-full justify-between rounded-xl border-white/10 bg-surface-low text-left font-normal shadow-none",
                                    field.value && "border-primary/30 text-primary",
                                  )}
                                />
                              }
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <MapPin className="size-4 shrink-0 opacity-70" />
                                <span className="truncate">
                                  {field.value || "აირჩიე ქალაქი"}
                                </span>
                              </span>
                              <span className="text-muted-foreground">⌄</span>
                            </PopoverTrigger>
                            <PopoverContent
                              align="start"
                              className="w-[min(100vw-2rem,28rem)] gap-0 overflow-hidden rounded-xl border-white/10 bg-surface-low p-0"
                            >
                              <div className="border-b border-white/8 p-2">
                                <div className="relative">
                                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                  <input
                                    aria-label="ქალაქის ძებნა"
                                    value={citySearch}
                                    onChange={(event) =>
                                      setCitySearch(event.target.value)
                                    }
                                    placeholder="ქალაქის ძებნა..."
                                    className="h-10 w-full rounded-lg border border-white/10 bg-surface-lowest pl-9 pr-3 text-sm outline-none focus:border-primary/50"
                                  />
                                </div>
                              </div>
                              <div className="max-h-64 overflow-y-auto p-1.5">
                                {citiesLoading ? (
                                  <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                                    ქალაქები იტვირთება...
                                  </p>
                                ) : citiesError ? (
                                  <p className="px-3 py-4 text-center text-sm text-destructive">
                                    ქალაქების ჩამონათვალი ვერ ჩაიტვირთა. სცადე ხელახლა ან
                                    დაელოდე რამდენიმე წუთს.
                                  </p>
                                ) : filteredCities.length === 0 ? (
                                  <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                                    {citySearch.trim()
                                      ? "ქალაქი ვერ მოიძებნა"
                                      : "ქალაქები ცარიელია"}
                                  </p>
                                ) : (
                                  filteredCities.map((city) => (
                                    <button
                                      key={city}
                                      type="button"
                                      className={cn(
                                        "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-white/5",
                                        city === selectedCity &&
                                          "bg-primary/12 text-primary",
                                      )}
                                      onClick={() => {
                                        field.onChange(city);
                                        setCityPopoverOpen(false);
                                        setCitySearch("");
                                      }}
                                    >
                                      <MapPin className="size-4 shrink-0 opacity-70" />
                                      {city}
                                    </button>
                                  ))
                                )}
                              </div>
                            </PopoverContent>
                          </Popover>
                          <FieldError errors={[fieldState.error]} />
                        </FieldContent>
                      </Field>
                    )}
                  />
                ) : null}

                {!isStudentRegistration ? (
                  <Controller
                    control={form.control}
                    name="instructorCategories"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={!!fieldState.error}>
                        <FieldLabel className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          სწავლების კატეგორიები
                        </FieldLabel>
                        <FieldContent>
                          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-surface-lowest p-3 sm:grid-cols-3">
                            {INSTRUCTOR_CATEGORY_OPTIONS.map((option) => {
                              const checked = field.value.includes(option.value);
                              return (
                                <label
                                  key={option.value}
                                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                                    checked
                                      ? "border-primary/40 bg-primary/10 text-primary"
                                      : "border-transparent text-muted-foreground hover:bg-white/5"
                                  }`}
                                >
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(nextChecked) => {
                                      if (option.value === "ALL") {
                                        field.onChange(
                                          nextChecked === true ? ["ALL"] : [],
                                        );
                                        return;
                                      }

                                      const withoutAll = field.value.filter(
                                        (value) => value !== "ALL",
                                      );
                                      field.onChange(
                                        nextChecked === true
                                          ? [...withoutAll, option.value]
                                          : withoutAll.filter(
                                              (value) => value !== option.value,
                                            ),
                                      );
                                    }}
                                  />
                                  {option.label}
                                </label>
                              );
                            })}
                          </div>
                          <p className="mt-2 px-1 text-xs text-muted-foreground">
                            აირჩიე ყველა კატეგორია, რომელსაც ასწავლი.
                          </p>
                          <FieldError errors={[fieldState.error]} />
                        </FieldContent>
                      </Field>
                    )}
                  />
                ) : null}

                {isStudentRegistration ? (
                  <Controller
                    control={form.control}
                    name="hasInstructorCode"
                    render={({ field }) => (
                      <Field orientation="horizontal" className="items-center gap-3 px-1">
                        <Checkbox
                          id="hasInstructorCode"
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            const hasCode = checked === true;
                            field.onChange(hasCode);
                            if (!hasCode) {
                              form.setValue("instructorCode", "");
                              form.clearErrors("instructorCode");
                            }
                          }}
                        />
                        <FieldLabel
                          htmlFor="hasInstructorCode"
                          className="text-sm font-medium text-foreground"
                        >
                          გაქვს ინსტრუქტორის კოდი?
                        </FieldLabel>
                      </Field>
                    )}
                  />
                ) : null}

                {isStudentRegistration && hasInstructorCode ? (
                  <Field data-invalid={!!form.formState.errors.instructorCode}>
                    <FieldLabel
                      htmlFor="instructorCode"
                      className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                      ინსტრუქტორის კოდი
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup className={inputGroupClassName}>
                        <InputGroupAddon>
                          <KeyRound />
                        </InputGroupAddon>
                        <InputGroupInput
                          id="instructorCode"
                          placeholder="მაგ: A1B2C3D4"
                          autoComplete="off"
                          spellCheck={false}
                          className="uppercase"
                          {...form.register("instructorCode", {
                            setValueAs: (value) =>
                              String(value).trim().toUpperCase(),
                          })}
                        />
                      </InputGroup>
                      <FieldError
                        errors={[form.formState.errors.instructorCode]}
                      />
                    </FieldContent>
                  </Field>
                ) : null}

                <Field data-invalid={!!form.formState.errors.password}>
                  <FieldLabel
                    htmlFor="password"
                    className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    პაროლი
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup className={inputGroupClassName}>
                      <InputGroupAddon>
                        <Lock />
                      </InputGroupAddon>
                      <InputGroupInput
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...form.register("password")}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-sm"
                          aria-label={
                            showPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"
                          }
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldError errors={[form.formState.errors.password]} />
                  </FieldContent>
                </Field>

                <Field data-invalid={!!form.formState.errors.repeatPassword}>
                  <FieldLabel
                    htmlFor="repeatPassword"
                    className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    პაროლის გამეორება
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup className={inputGroupClassName}>
                      <InputGroupAddon>
                        <Lock />
                      </InputGroupAddon>
                      <InputGroupInput
                        id="repeatPassword"
                        type={showRepeatPassword ? "text" : "password"}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...form.register("repeatPassword")}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-sm"
                          aria-label={
                            showRepeatPassword
                              ? "პაროლის დამალვა"
                              : "პაროლის ჩვენება"
                          }
                          onClick={() =>
                            setShowRepeatPassword((prev) => !prev)
                          }
                        >
                          {showRepeatPassword ? <EyeOff /> : <Eye />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldError
                      errors={[form.formState.errors.repeatPassword]}
                    />
                  </FieldContent>
                </Field>

                <Controller
                  control={form.control}
                  name="terms"
                  render={({ field, fieldState }) => (
                    <Field
                      orientation="horizontal"
                      data-invalid={!!fieldState.error}
                      className="items-start gap-2 px-1"
                    >
                      <Checkbox
                        id="terms"
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                        className="mt-0.5 shrink-0"
                      />
                      <FieldContent className="min-w-0">
                        <FieldLabel
                          htmlFor="terms"
                          className="flex-wrap items-center gap-x-1 gap-y-0.5 text-xs leading-relaxed font-semibold text-muted-foreground"
                        >
                          <span>ვეთანხმები</span>
                          <Link
                            href="/terms"
                            className="inline-block text-primary hover:underline"
                          >
                            წესებსა და პირობებს
                          </Link>
                          <span>და</span>
                          <Link
                            href="/privacy"
                            className="inline-block text-primary hover:underline"
                          >
                            კონფიდენციალურობის პოლიტიკას
                          </Link>
                          .
                        </FieldLabel>
                        <FieldError errors={[fieldState.error]} />
                      </FieldContent>
                    </Field>
                  )}
                />

                <TurnstileField {...turnstileProps} />

                <Button
                  type="submit"
                  className="h-14 w-full rounded-xl bg-primary text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 hover:text-primary-foreground active:scale-[0.98]"
                  disabled={isPending || submitBlocked}
                >
                  {isPending ? "იქმნება..." : "ანგარიშის შექმნა"}
                  <ArrowRight className="size-5" />
                </Button>

                <p className="text-center text-muted-foreground">
                  უკვე გაქვს ანგარიში?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-primary hover:underline"
                  >
                    შესვლა
                  </Link>
                </p>
              </form>
            </Form>
          </div>
        </section>
      </div>

      {/* <footer className="pointer-events-none absolute bottom-6 z-10 flex w-full justify-center px-6">
        <div className="glass flex items-center gap-8 rounded-full px-4 py-2">
          <AvatarGroup>
            {SOCIAL_PROOF_IMAGES.map((src, index) => (
              <Avatar key={src} className="size-8">
                <AvatarImage
                  src={src}
                  alt={`${APP_BRAND_NAME_LATIN} სტუდენტი ${index + 1}`}
                />
                <AvatarFallback>S{index + 1}</AvatarFallback>
              </Avatar>
            ))}
            <AvatarGroupCount className="size-8 bg-primary-container text-[10px] font-bold text-on-primary-container">
              +12k
            </AvatarGroupCount>
          </AvatarGroup>
          <p className="text-xs font-semibold text-muted-foreground">
            მძღოლების ნდობა მსოფლიო მასშტაბით
          </p>
        </div>
      </footer> */}
    </div>
  );
}
