"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  History,
  Layers,
  Play,
  RefreshCw,
  Sparkles,
  Video,
} from "lucide-react";

import { LoadingCenter, LoadingRow } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TheoryCatalogAside } from "@/features/theory/components/theory-catalog-aside";
import {
  TheoryCatalogPageSkeleton,
  TheoryTicketsGridSkeleton,
} from "@/features/theory/components/theory-catalog-skeleton";
import {
  licenseHint,
  THEORY_CATALOG_ASIDE,
  ticketStudyBlurb,
} from "@/features/theory/theory-catalog-copy";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  useLicenseCategories,
  usePublishedQuizzes,
  useQuizStudentState,
  useStartQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import {
  DEFAULT_LICENSE_CATEGORY,
  parseLicenseCategoryId,
  readStoredLicenseCategory,
  storeLicenseCategory,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { THEORY_CATALOG_TICKETS_PER_PAGE } from "@/features/quizzes/api/quizzes";
import { KVIZI_BASE_PATH, THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizCatalogInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ticketPage = Math.max(
    1,
    Number(searchParams.get("page")) || 1,
  );

  const [license, setLicense] = useState<LicenseCategoryId>(
    DEFAULT_LICENSE_CATEGORY,
  );
  const [licenseReady, setLicenseReady] = useState(false);

  useEffect(() => {
    const fromUrl = searchParams.get("license");
    const next = fromUrl
      ? parseLicenseCategoryId(fromUrl)
      : readStoredLicenseCategory();
    setLicense(next);
    storeLicenseCategory(next);
    setLicenseReady(true);
  }, [searchParams]);

  const selectLicense = (next: LicenseCategoryId) => {
    setLicense(next);
    storeLicenseCategory(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("license", next);
    params.delete("page");
    router.replace(`${THEORY_BASE_PATH}?${params.toString()}`, { scroll: false });
  };

  const goTicketPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("license", license);
    if (nextPage <= 1) params.delete("page");
    else params.set("page", String(nextPage));
    router.replace(`${THEORY_BASE_PATH}?${params.toString()}`, {
      scroll: false,
    });
  };

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isFetching: categoriesFetching,
  } = useLicenseCategories(licenseReady);
  const {
    data: ticketsPage,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePublishedQuizzes(license, ticketPage, licenseReady);
  const tickets = ticketsPage?.items ?? [];
  const ticketsTotal = ticketsPage?.total ?? 0;
  const ticketsPageCount = ticketsPage?.pageCount ?? 1;
  const { data: examState } = useQuizStudentState(licenseReady, license);
  const startExam = useStartQuizAttempt();

  const activeCategory =
    categories.find((row) => row.id === license) ??
    categories.find((row) => row.id === "B");

  const catalogBootstrapping =
    !licenseReady ||
    categoriesLoading ||
    (isLoading && tickets.length === 0 && !isError);
  const licenseStatsPending =
    catalogBootstrapping ||
    (categoriesFetching && !(activeCategory?.questionCount ?? 0));
  const hint = licenseHint(license);
  const ticketsSwitchLoading = !catalogBootstrapping && isLoading;
  const examQuestions =
    examState?.examQuestionCount ??
    activeCategory?.exam.questionCount ??
    30;
  const examMaxErrors =
    examState?.examMaxErrors ?? activeCategory?.exam.maxErrors ?? 3;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
        <header className="space-y-4 border-b border-white/8 pb-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary uppercase">
                <BookOpen className="size-4" aria-hidden />
                თეორია
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                თეორიის ბილეთები
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                სრულიად უფასო —{" "}
                <span className="text-foreground">
                  რეგისტრაცია და შესვლა არ არის საჭირო
                </span>
                . აირჩიე კატეგორია და ბილეთი სწავლის რეჟიმში. გამოცდა:{" "}
                {examQuestions} კითხვა, მაქს. {examMaxErrors} შეცდომა (
                {activeCategory?.label ?? "B, B1"}).
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button
                size="sm"
                nativeButton={false}
                render={
                  <Link
                    href={`/theory/study?license=${encodeURIComponent(license)}`}
                  />
                }
              >
                <BookOpenCheck className="size-4" />
                კითხვების ბანკი
                {activeCategory?.questionCount
                  ? ` (${activeCategory.questionCount})`
                  : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={KVIZI_BASE_PATH} />}
              >
                <Video className="size-4" />
                პრაქტიკული ქვიზი
              </Button>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={`${THEORY_BASE_PATH}/history`} />}
              >
                <History className="size-4" />
                გამოცდის ისტორია
              </Button>
            </div>
          </div>
        </header>

        {catalogBootstrapping ? (
          <TheoryCatalogPageSkeleton />
        ) : (
          <TooltipProvider delay={200}>
            <>
              <section
                aria-labelledby="license-categories-heading"
                className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]"
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                      კატეგორია
                    </p>
                    <h2
                      id="license-categories-heading"
                      className="text-xl font-bold tracking-tight md:text-2xl"
                    >
                      მართვის მოწმობის კატეგორია
                    </h2>
                    <p className="text-sm text-muted-foreground lg:hidden">
                      {hint.summary}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                    {(categories.length > 0
                      ? categories
                      : [
                          {
                            id: "B" as const,
                            label: "B, B1",
                            shortLabel: "B",
                            enabled: true,
                            examReady: false,
                            questionCount: 0,
                            ticketCount: 0,
                            exam: {
                              questionCount: 30,
                              maxErrors: 3,
                              timeLimitSeconds: 1800,
                            },
                          },
                        ]
                    ).map((category) => {
                      const selected = category.id === license;
                      return (
                        <Tooltip key={category.id}>
                          <TooltipTrigger
                            render={
                              <button
                                type="button"
                                disabled={!category.enabled}
                                onClick={() => selectLicense(category.id)}
                                className={cn(
                                  "relative rounded-2xl border px-3 py-3.5 text-left transition duration-200",
                                  selected &&
                                    "border-primary bg-gradient-to-br from-primary/15 to-primary/5 shadow-lg shadow-primary/10 ring-2 ring-primary/35",
                                  !selected &&
                                    category.enabled &&
                                    "border-border/70 bg-card hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md",
                                  !category.enabled &&
                                    "cursor-not-allowed border-dashed border-border/50 bg-muted/30 opacity-55",
                                )}
                              >
                                <p className="text-lg font-extrabold tracking-tight">
                                  {category.shortLabel}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                                  {category.enabled
                                    ? category.label
                                    : `${category.label} · მალე`}
                                </p>
                                {category.enabled &&
                                category.questionCount > 0 ? (
                                  <span className="mt-2 inline-block rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary tabular-nums">
                                    {category.questionCount} კითხვა
                                  </span>
                                ) : null}
                              </button>
                            }
                          />
                          <TooltipContent side="bottom" className="max-w-xs text-xs">
                            {category.enabled
                              ? `${category.label} — ${category.questionCount} კითხვა, ${category.ticketCount} ბილეთი`
                              : "მალე დაემატება სრული ბანკი"}
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                  <TheoryCatalogAside
                    className="lg:hidden"
                    title={THEORY_CATALOG_ASIDE.category.title}
                    items={THEORY_CATALOG_ASIDE.category.items}
                  />
                </div>
                <TheoryCatalogAside
                  className="hidden lg:block"
                  title={THEORY_CATALOG_ASIDE.category.title}
                  items={THEORY_CATALOG_ASIDE.category.items}
                />
              </section>

              <section
                aria-labelledby="theory-bank-heading"
                className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.12] via-card to-emerald-500/[0.06] p-6 shadow-md md:p-8"
              >
                <div
                  className="pointer-events-none absolute -top-16 right-0 size-48 rounded-full bg-primary/10 blur-3xl"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute -bottom-20 left-10 size-56 rounded-full bg-emerald-400/10 blur-3xl"
                  aria-hidden
                />
                <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between lg:flex-col lg:items-stretch">
                    <div className="space-y-3">
                      <p
                        id="theory-bank-heading"
                        className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-primary uppercase"
                      >
                        <Sparkles className="size-3.5" aria-hidden />
                        კითხვების ბანკი
                      </p>
                      {licenseStatsPending ? (
                        <LoadingRow message="სტატისტიკა იტვირთება..." size={22} />
                      ) : (
                        <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                          {activeCategory?.questionCount ?? "—"} კითხვა
                          <span className="mt-1 block text-base font-semibold text-muted-foreground md:inline md:mt-0 md:font-bold">
                            {" "}
                            · starti სტილი
                          </span>
                        </h2>
                      )}
                      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                        მარცხნივ თემები, გვერდებად ნავიგაცია, ძებნა ID-ით და
                        შემთხვევითი რეჟიმი.
                      </p>
                      {!licenseStatsPending ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="rounded-full border border-border/70 bg-background/80 px-3 py-1 text-xs font-medium tabular-nums">
                            {activeCategory?.ticketCount ?? 0} თემა
                          </span>
                          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                            უფასო სწავლა
                          </span>
                        </div>
                      ) : null}
                    </div>
                    <Button
                      size="lg"
                      nativeButton={false}
                      className="w-full shrink-0 shadow-lg shadow-primary/20 md:w-auto lg:w-full"
                      disabled={licenseStatsPending}
                      render={
                        <Link
                          href={`/theory/study?license=${encodeURIComponent(license)}`}
                        />
                      }
                    >
                      <BookOpenCheck className="size-5" />
                      გახსენი ბანკი
                    </Button>
                  </div>
                  <TheoryCatalogAside
                    className="border-primary/15 bg-background/60 backdrop-blur-sm"
                    title={THEORY_CATALOG_ASIDE.bank.title}
                    items={THEORY_CATALOG_ASIDE.bank.items}
                  />
                </div>
              </section>

              <section
                aria-labelledby="theory-tickets-heading"
                className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]"
              >
                <div className="relative space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="space-y-1">
                      <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-primary uppercase">
                        <Layers className="size-3.5" />
                        სწავლა
                      </p>
                      <h2
                        id="theory-tickets-heading"
                        className="text-xl font-bold tracking-tight md:text-2xl"
                      >
                        ბილეთების კატალოგი
                      </h2>
                    </div>
                    {!isError ? (
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {isFetching && !isLoading ? (
                          <span className="inline-flex items-center gap-2">
                            <LoadingRow size={18} />
                            განახლება…
                          </span>
                        ) : (
                          `${ticketsTotal} გამოქვეყნებული ბილეთი · გვერდი ${ticketPage}/${ticketsPageCount}`
                        )}
                      </p>
                    ) : null}
                  </div>

                  {ticketsSwitchLoading ? (
                    <div
                      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/55 backdrop-blur-[2px]"
                      aria-hidden
                    >
                      <LoadingCenter size={36} message="ბილეთები იტვირთება..." />
                    </div>
                  ) : null}

          {isError ? (
            <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-4">
              <p className="text-sm text-destructive">
                {error instanceof Error
                  ? error.message
                  : "ბილეთები ვერ ჩაიტვირთა"}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                <RefreshCw className="size-4" />
                ხელახლა
              </Button>
            </div>
          ) : tickets.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ოფიციალური თეორიის ბილეთები (№1–30) — შეივსება ადმინიდან. ახლა ცარიელია.
                პრაქტიკული 20 კითხვა —{" "}
                <Link
                  href={KVIZI_BASE_PATH}
                  className="font-medium text-primary hover:underline"
                >
                  ქვიზი
                </Link>
                .
              </p>
              <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
                {Array.from({ length: 30 }, (_, index) => (
                  <li
                    key={index}
                    className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/20 text-xs font-bold text-muted-foreground"
                  >
                    {index + 1}
                  </li>
                ))}
              </ul>
            </div>
          ) : isLoading ? (
            <TheoryTicketsGridSkeleton />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {tickets.map((quiz) => (
                <li key={quiz.id}>
                  <Card className="group flex h-full flex-col overflow-hidden border-border/70 bg-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
                    <CardHeader className="space-y-2 border-b border-border/50 bg-gradient-to-br from-primary/[0.07] to-transparent pb-4">
                      <p className="inline-flex w-fit rounded-full bg-primary/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-primary uppercase">
                        ბილეთი №{quiz.slug}
                      </p>
                      <h3 className="text-base font-bold leading-snug md:text-lg">
                        {quiz.title}
                      </h3>
                      <p className="text-xs font-medium text-muted-foreground tabular-nums">
                        {quiz.questionCount} კითხვა · სწავლის რეჟიმი
                      </p>
                    </CardHeader>
                    <CardContent className="flex-1 pt-4">
                      <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                        {quiz.description?.trim() ||
                          ticketStudyBlurb(quiz.title, quiz.questionCount)}
                      </p>
                    </CardContent>
                    <CardFooter className="pt-0">
                      <Button
                        className="w-full shadow-sm group-hover:shadow-md"
                        nativeButton={false}
                        render={
                          <Link
                            href={`${THEORY_BASE_PATH}/${quiz.slug}?license=${license}`}
                          />
                        }
                      >
                        სწავლა
                        <ChevronRight className="size-4 transition group-hover:translate-x-0.5" />
                      </Button>
                    </CardFooter>
                  </Card>
                </li>
              ))}
            </ul>
          )}

                  {ticketsPageCount > 1 ? (
                    <nav
                      className="flex flex-wrap items-center justify-center gap-1 pt-2"
                      aria-label="ბილეთების გვერდები"
                    >
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        disabled={ticketPage <= 1 || isFetching}
                        onClick={() => goTicketPage(ticketPage - 1)}
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                      {Array.from(
                        { length: Math.min(5, ticketsPageCount) },
                        (_, i) => {
                          const start = Math.max(
                            1,
                            Math.min(
                              ticketPage - 2,
                              ticketsPageCount - 4,
                            ),
                          );
                          const n = start + i;
                          if (n > ticketsPageCount) return null;
                          return (
                            <Button
                              key={n}
                              type="button"
                              size="sm"
                              variant={n === ticketPage ? "default" : "ghost"}
                              className="min-w-9 tabular-nums"
                              disabled={isFetching}
                              onClick={() => goTicketPage(n)}
                            >
                              {n}
                            </Button>
                          );
                        },
                      )}
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        disabled={
                          ticketPage >= ticketsPageCount || isFetching
                        }
                        onClick={() => goTicketPage(ticketPage + 1)}
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                      <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                        {THEORY_CATALOG_TICKETS_PER_PAGE} ბილეთი / გვერდი
                      </span>
                    </nav>
                  ) : null}

                  <TheoryCatalogAside
                    className="lg:hidden"
                    title={THEORY_CATALOG_ASIDE.tickets.title}
                    items={THEORY_CATALOG_ASIDE.tickets.items}
                  />
                </div>
                <TheoryCatalogAside
                  className="hidden lg:block lg:self-start"
                  title={THEORY_CATALOG_ASIDE.tickets.title}
                  items={THEORY_CATALOG_ASIDE.tickets.items}
                />
              </section>
            </>
          </TooltipProvider>
        )}

        <section aria-labelledby="theory-exam-heading">
          <Card
            id="exam"
            className="scroll-mt-24 border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card"
          >
            <CardHeader className="space-y-1">
              <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                გამოცდა
              </p>
              <h2 id="theory-exam-heading" className="text-lg font-bold">
                თეორიის გამოცდის სიმულაცია
              </h2>
            </CardHeader>
            <CardContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
              <p>
                {examQuestions} შემთხვევითი კითხვა, მაქს. {examMaxErrors} შეცდომა
                — ოფიციალური ფორმატი.{" "}
                <span className="text-foreground">რეგისტრაცია არ სჭირდება.</span>
              </p>
              {examState?.inProgressAttemptId ? (
                <p className="font-medium text-primary">
                  გაქვს დაუსრულებელი გამოცდა ამ ბრაუზერში — გააგრძელე.
                </p>
              ) : examState?.canStartExam ? (
                <p>ბანკი მზადაა — დააჭირე და დაიწყე აქვე.</p>
              ) : licenseReady && examState ? (
                <p>
                  გამოცდის დასაწყებად საჭიროა საკმარისი კითხვა (
                  {examState.poolQuestionCount ?? 0}/{examQuestions}).
                </p>
              ) : (
                <LoadingRow message="გამოცდის სტატუსი იტვირთება..." size={18} />
              )}
            </CardContent>
            <CardFooter className="flex flex-wrap gap-2">
              <Button
                size="lg"
                disabled={
                  !licenseReady ||
                  startExam.isPending ||
                  (!examState?.canStartExam && !examState?.inProgressAttemptId)
                }
                onClick={() => {
                  if (examState?.inProgressAttemptId) {
                    router.push(
                      `${THEORY_BASE_PATH}/exam/attempt/${examState.inProgressAttemptId}`,
                    );
                    return;
                  }
                  startExam.mutate(
                    { license },
                    {
                      onSuccess: (attempt) => {
                        router.push(
                          `${THEORY_BASE_PATH}/exam/attempt/${attempt.attemptId}`,
                        );
                      },
                    },
                  );
                }}
              >
                <Play className="size-4" />
                {startExam.isPending
                  ? "იწყება..."
                  : examState?.inProgressAttemptId
                    ? "გაგრძელება"
                    : "გამოცდის დაწყება"}
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href={`${THEORY_BASE_PATH}/history`} />}
              >
                <History className="size-4" />
                გამოცდის ისტორია
              </Button>
            </CardFooter>
          </Card>
        </section>
      </div>
    </main>
  );
}

export function QuizCatalogPage() {
  return <QuizCatalogInner />;
}
