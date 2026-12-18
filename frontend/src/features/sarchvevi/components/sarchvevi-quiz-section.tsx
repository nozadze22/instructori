"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  History,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { ProfileEditModal } from "@/components/shared/profile-edit-modal";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type {
  AttemptResult,
  PublicQuiz,
  PublicQuizDetail,
  QuizPerQuizState,
} from "@/features/quizzes/api/quizzes";
import {
  usePracticeQuiz,
  usePracticeQuizzes,
  useQuizAnswerKey,
  useQuizAttempt,
  useQuizStudentState,
  useSaveQuizAnswer,
  useStartQuizAttempt,
  useSubmitQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import {
  QUIZ_MAX_ATTEMPTS_PER_USER,
} from "@/features/quizzes/quiz-constants";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["ა", "ბ", "გ", "დ"] as const;

type Mode =
  | { kind: "list" }
  | { kind: "browse"; quiz: PublicQuiz }
  | { kind: "answerKey"; quiz: PublicQuiz }
  | { kind: "playing"; quiz: PublicQuiz; attemptId: string }
  | { kind: "result"; quiz: PublicQuiz; result: AttemptResult };

type DeepLinkMode = Exclude<Mode, { kind: "list" }>;

type SarchveviQuizSectionProps = {
  /** ვიდეოს ქვევით პირველი ქვიზი იხსნება კითხვების ხედით. */
  autoOpenFirstQuiz?: boolean;
  /** სწავლის რეჟიმი — სწორი პასუხები და განმარტება ჩანს (public API). */
  studyModeBrowse?: boolean;
};

/** სარჩევიზე per-ticket ცდები ჯერ არ არის theory-ზე — მხოლოდ სწავლა + გამოცდა `/quizzes`-ზე. */
const TICKET_PRACTICE_ATTEMPTS_ENABLED = false;

export function SarchveviQuizSection({
  autoOpenFirstQuiz = false,
  studyModeBrowse = false,
}: SarchveviQuizSectionProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: me, isPending: meLoading } = useGetMe();
  const { data: quizzes = [], isLoading, isError, error } =
    usePracticeQuizzes();
  const startAttempt = useStartQuizAttempt();
  const [mode, setMode] = useState<Mode>({ kind: "list" });

  const isStudent = me?.role === "USER";
  const { data: studentState } = useQuizStudentState(isStudent);
  const stateByQuizId = useMemo(() => {
    const map = new Map<string, QuizPerQuizState>();
    for (const row of studentState?.quizzes ?? []) {
      map.set(row.quizId, row);
    }
    return map;
  }, [studentState?.quizzes]);

  const loginNext = `/login?next=${encodeURIComponent(`${pathname}#quizzes`)}`;
  const maxAttempts =
    studentState?.maxAttemptsPerQuiz && studentState.maxAttemptsPerQuiz > 0
      ? studentState.maxAttemptsPerQuiz
      : QUIZ_MAX_ATTEMPTS_PER_USER;

  const questionFromUrl = Math.max(
    1,
    Number(searchParams.get("q")) || 1,
  );

  const replaceQuizUrl = (patch: {
    open?: string | null;
    mode?: string | null;
    q?: number | null;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (patch.open === null) params.delete("open");
    else if (patch.open != null) params.set("open", patch.open);

    if (patch.mode === null) params.delete("mode");
    else if (patch.mode != null) params.set("mode", patch.mode);

    if (patch.q === null) params.delete("q");
    else if (patch.q != null) params.set("q", String(patch.q));

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const goToList = () => {
    setMode({ kind: "list" });
    replaceQuizUrl({ open: null, mode: null, q: null });
  };

  const openBrowse = (quiz: PublicQuiz, question = 1) => {
    setMode({ kind: "browse", quiz });
    replaceQuizUrl({
      open: quiz.slug,
      mode: "browse",
      q: Math.max(1, question),
    });
  };

  const openAnswerKey = (quiz: PublicQuiz, question = 1) => {
    setMode({ kind: "answerKey", quiz });
    replaceQuizUrl({
      open: quiz.slug,
      mode: "answer-key",
      q: Math.max(1, question),
    });
  };

  const [autoOpened, setAutoOpened] = useState(false);

  const deepLinkTarget = useMemo((): DeepLinkMode | null => {
    const openSlug = searchParams.get("open");
    const viewMode = searchParams.get("mode");
    if (!openSlug || quizzes.length === 0) return null;
    const quiz = quizzes.find((q) => q.slug === openSlug);
    if (!quiz) return null;

    const state = stateByQuizId.get(quiz.id);

    if (viewMode === "answer-key") {
      return { kind: "answerKey", quiz };
    }

    if (viewMode === "browse" || !viewMode) {
      if (isStudent && state?.attemptsExhausted) {
        return { kind: "answerKey", quiz };
      }
      return { kind: "browse", quiz };
    }

    return null;
  }, [searchParams, quizzes, isStudent, stateByQuizId]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (
      !autoOpenFirstQuiz ||
      autoOpened ||
      quizzes.length === 0 ||
      deepLinkTarget ||
      searchParams.get("open")
    ) {
      return;
    }
    setAutoOpened(true);
    const first = quizzes[0]!;
    setMode({ kind: "browse", quiz: first });
    replaceQuizUrl({ open: first.slug, mode: "browse", q: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync once on mount
  }, [autoOpenFirstQuiz, autoOpened, quizzes, deepLinkTarget, searchParams]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const deepLinkKey = deepLinkTarget
    ? `${deepLinkTarget.kind}:${deepLinkTarget.quiz.id}`
    : null;
  const [appliedDeepLinkKey, setAppliedDeepLinkKey] = useState<string | null>(
    null,
  );

  if (deepLinkTarget && deepLinkKey && deepLinkKey !== appliedDeepLinkKey) {
    setAppliedDeepLinkKey(deepLinkKey);
    setMode(deepLinkTarget);
  }

  if (isLoading || meLoading) {
    return (
      <section id="quizzes" className="scroll-mt-24">
        <LoadingFallback message="კითხვები იტვირთება..." />
      </section>
    );
  }

  if (isError) {
    return (
      <section id="quizzes" className="scroll-mt-24">
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "კითხვები ვერ ჩაიტვირთა"}
        </p>
      </section>
    );
  }

  const startPlaying = (quiz: PublicQuiz) => {
    const state = stateByQuizId.get(quiz.id);
    if (state?.attemptsExhausted && !state.inProgressAttemptId) {
      openAnswerKey(quiz);
      return;
    }
    if (state?.inProgressAttemptId) {
      setMode({
        kind: "playing",
        quiz,
        attemptId: state.inProgressAttemptId,
      });
      replaceQuizUrl({
        open: quiz.slug,
        mode: "playing",
        q: null,
      });
      return;
    }
    startAttempt.mutate(quiz.id, {
      onSuccess: (attempt) => {
        setMode({
          kind: "playing",
          quiz,
          attemptId: attempt.attemptId,
        });
        replaceQuizUrl({
          open: quiz.slug,
          mode: "playing",
          q: null,
        });
      },
    });
  };

  const openQuizView = (quiz: PublicQuiz) => {
    const state = stateByQuizId.get(quiz.id);
    if (isStudent && state?.attemptsExhausted) {
      openAnswerKey(quiz);
      return;
    }
    openBrowse(quiz);
  };

  const onQuestionChange = (questionIndexZeroBased: number) => {
    replaceQuizUrl({ q: questionIndexZeroBased + 1 });
  };

  return (
    <section id="quizzes" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-[0.16em] text-primary uppercase">
            <BookOpenCheck className="size-3.5" />
            პრაქტიკული ქვიზი
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
            {mode.kind === "list"
              ? "პრაქტიკული გამოცდის კითხვები"
              : mode.kind === "browse"
                ? mode.quiz.title
                : mode.kind === "playing"
                  ? mode.quiz.title
                  : "შედეგი"}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-foreground/70">
            {mode.kind === "browse"
              ? isStudent
                ? `კითხვების ნახვა ყოველთვის შეგიძლია · პასუხის გაცემა მხოლოდ ${maxAttempts} მცდელობაზე`
                : "კითხვები ყველასთვის ხელმისაწვდომია · პასუხის გაცემა მხოლოდ სტუდენტს"
              : mode.kind === "answerKey"
                ? `${maxAttempts} მცდელობა ამოიწურა — იხილე კითხვები და სწორი პასუხები (განმარტებებით)`
                : isStudent
                  ? `სტუდენტისთვის: მაქს. ${maxAttempts} მცდელობა თითო ვიქტორინაზე · ამოწურვის შემდეგ მხოლოდ კითხვები და პასუხები`
                  : `20 კითხვა · 4 პასუხი · მაქს. ${maxAttempts} მცდელობა სტუდენტისთვის`}
          </p>
        </div>
        {isStudent && mode.kind === "list" ? (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/profile#profile-quiz-history" />}
          >
            <History className="size-4" />
            ისტორია
          </Button>
        ) : null}
        {mode.kind !== "list" ? (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-full border-primary/25 bg-background/95 px-3.5 font-semibold shadow-sm shadow-primary/5 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-primary/10"
            onClick={goToList}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            სიაში დაბრუნება
          </Button>
        ) : null}
      </div>

      {mode.kind === "list" && isStudent ? (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/8 via-card to-sky-500/5 px-4 py-3.5 text-sm shadow-sm">
          <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p className="leading-relaxed text-foreground/85">
            თითო სტუდენტს ამ ვიქტორინაზე მხოლოდ{" "}
            <span className="font-bold text-foreground">{maxAttempts}</span>{" "}
            მცდელობა აქვს. როცა ყველა მცდელობა გამოყენებულია, ახალი ტესტი აღარ
            იწყება — ხელმისაწვდომია მხოლოდ კითხვებისა და სწორი პასუხების ნახვა.
          </p>
        </div>
      ) : null}

      {mode.kind === "list" ? (
        <div className="space-y-4">
          {quizzes.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-primary/20 bg-primary/5 px-4 py-12 text-center text-sm text-muted-foreground">
              გამოქვეყნებული ვიქტორინები ჯერ არ არის.
            </p>
          ) : (
            <ul className="grid gap-4">
              {quizzes.map((quiz) => (
                <li key={quiz.id}>
                  <QuizCatalogCard
                    quiz={quiz}
                    quizState={stateByQuizId.get(quiz.id)}
                    maxAttempts={maxAttempts}
                    isStudent={isStudent}
                    isLoggedIn={Boolean(me)}
                    loginNext={loginNext}
                    startPending={startAttempt.isPending}
                    onBrowse={() => openQuizView(quiz)}
                    onStart={() => startPlaying(quiz)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {mode.kind === "browse" ? (
        <PublicQuizBrowse
          slug={mode.quiz.slug}
          studyMode={studyModeBrowse}
          questionNumber={questionFromUrl}
          onQuestionNumberChange={onQuestionChange}
          quizState={stateByQuizId.get(mode.quiz.id)}
          maxAttempts={maxAttempts}
          isStudent={isStudent}
          isLoggedIn={Boolean(me)}
          loginNext={loginNext}
          startPending={startAttempt.isPending}
          onStartAnswering={() => startPlaying(mode.quiz)}
          practiceAttemptsEnabled={TICKET_PRACTICE_ATTEMPTS_ENABLED}
        />
      ) : null}

      {mode.kind === "answerKey" ? (
        <QuizAnswerKeyBrowse
          slug={mode.quiz.slug}
          questionNumber={questionFromUrl}
          onQuestionNumberChange={onQuestionChange}
        />
      ) : null}

      {mode.kind === "playing" ? (
        <InlineQuizPlayer
          attemptId={mode.attemptId}
          onSubmitted={(result) =>
            setMode({ kind: "result", quiz: mode.quiz, result })
          }
        />
      ) : null}

      {mode.kind === "result" ? (
        <InlineQuizResult
          result={mode.result}
          canRetake={!stateByQuizId.get(mode.quiz.id)?.attemptsExhausted}
          onRetake={() => startPlaying(mode.quiz)}
          retakePending={startAttempt.isPending}
          onBack={goToList}
          onViewAnswerKey={() => setMode({ kind: "answerKey", quiz: mode.quiz })}
          attemptsExhausted={Boolean(
            stateByQuizId.get(mode.quiz.id)?.attemptsExhausted,
          )}
        />
      ) : null}
    </section>
  );
}

function QuizCatalogCard({
  quiz,
  quizState,
  maxAttempts,
  isStudent,
  isLoggedIn,
  loginNext,
  startPending,
  onBrowse,
  onStart,
}: {
  quiz: PublicQuiz;
  quizState?: QuizPerQuizState;
  maxAttempts: number;
  isStudent: boolean;
  isLoggedIn: boolean;
  loginNext: string;
  startPending: boolean;
  onBrowse: () => void;
  onStart: () => void;
}) {
  const exhausted = Boolean(quizState?.attemptsExhausted);
  const canStart = quizState?.canStart ?? true;
  const inProgress = Boolean(quizState?.inProgressAttemptId);
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-[0_12px_40px_-24px_rgba(2,132,199,0.45)] transition hover:border-primary/30 hover:shadow-[0_18px_48px_-20px_rgba(2,132,199,0.55)]">
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-sky-400 via-primary to-sky-700"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/15"
      />

      <div className="relative flex flex-col gap-5 p-5 pl-6 sm:flex-row sm:items-stretch sm:justify-between sm:p-6 sm:pl-7">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold tracking-wide text-primary uppercase">
              <Sparkles className="size-3" />
              პრაქტიკული
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground/70">
              {quiz.questionCount} კითხვა
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground/70">
              4 ვარიანტი
            </span>
            {isStudent && quizState ? (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                {exhausted
                  ? "მცდელობები ამოიწურა"
                  : `დარჩა ${quizState.remainingAttempts}/${maxAttempts}`}
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-extrabold tracking-tight text-foreground md:text-2xl">
              {quiz.title}
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-foreground/75">
              {quiz.description?.trim() || "აღწერა არ არის."}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col justify-center gap-2.5 sm:w-[13.5rem]">
          {TICKET_PRACTICE_ATTEMPTS_ENABLED && isStudent && !exhausted ? (
            <Button
              size="lg"
              className="h-11 w-full justify-center gap-2 text-sm font-bold shadow-md shadow-primary/25"
              disabled={startPending || !canStart}
              onClick={onStart}
            >
              <Play className="size-4 fill-current" />
              {startPending
                ? "იწყება..."
                : inProgress
                  ? "გაგრძელება"
                  : "ქვიზის დაწყება"}
            </Button>
          ) : null}
          {isStudent && exhausted ? (
            <>
              <Button
                size="lg"
                variant="secondary"
                className="h-11 w-full cursor-pointer justify-center gap-2 text-sm font-bold"
                onClick={onBrowse}
              >
                <CheckCircle2 className="size-4" />
                კითხვები და პასუხები
              </Button>
              <p className="rounded-xl border border-slate-200/80 bg-muted/40 px-3 py-2 text-center text-xs leading-relaxed text-foreground/75 dark:border-white/10">
                {maxAttempts}/{maxAttempts} მცდელობა გამოყენებულია · ახალი ტესტი
                ვერ დაიწყება
              </p>
            </>
          ) : null}

          {TICKET_PRACTICE_ATTEMPTS_ENABLED && !isLoggedIn ? (
            <Button
              size="lg"
              className="h-11 w-full justify-center gap-2 text-sm font-bold shadow-md shadow-primary/25"
              render={<Link href={loginNext} />}
            >
              <Play className="size-4 fill-current" />
              შესვლა და დაწყება
            </Button>
          ) : null}

          {!exhausted ? (
            <Button
              variant="outline"
              size="lg"
              className="h-11 w-full justify-center gap-2 border-primary/20 bg-background/80 text-sm font-semibold"
              onClick={onBrowse}
            >
              <Eye className="size-4" />
              კითხვების ნახვა
            </Button>
          ) : null}

          {!isStudent ? (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5 text-center">
              <p className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-100">
                <Lock className="size-3.5 shrink-0" />
                პასუხი მხოლოდ სტუდენტს
              </p>
            </div>
          ) : exhausted ? (
            <p className="text-center text-xs font-medium text-foreground/60">
              მხოლოდ სწავლის რეჟიმი — კითხვები და სწორი პასუხები
            </p>
          ) : (
            <p className="text-center text-xs font-medium text-foreground/60">
              შეგიძლია ნახო და შემდეგ უპასუხო ({maxAttempts} მცდელობა სულ)
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function AnswerGateBanner({
  isStudent,
  isLoggedIn,
  loginNext,
  startPending,
  quizState,
  maxAttempts,
  onStartAnswering,
}: {
  isStudent: boolean;
  isLoggedIn: boolean;
  loginNext: string;
  startPending: boolean;
  quizState?: QuizPerQuizState;
  maxAttempts: number;
  onStartAnswering: () => void;
}) {
  const exhausted = Boolean(quizState?.attemptsExhausted);
  const canStart = quizState?.canStart ?? true;
  return (
    <div className="overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-sky-50 via-white to-primary/10 shadow-[0_16px_40px_-28px_rgba(2,132,199,0.65)] dark:from-sky-950/40 dark:via-card dark:to-primary/20">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
            <Sparkles className="size-3.5" />
            მზად ხარ პასუხისთვის?
          </p>
          <p className="max-w-md text-base font-semibold leading-snug text-foreground">
            კითხვების ნახვა უფასოა. პასუხის გასაცემად საჭიროა სტუდენტის ანგარიში.
          </p>
          {!isStudent ? (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-sm font-bold text-amber-900 dark:text-amber-100">
              <Lock className="size-3.5" />
              პასუხის გაცემა მხოლოდ სტუდენტის ანგარიშით
            </p>
          ) : exhausted ? (
            <p className="text-sm font-medium text-foreground/70">
              ყველა {maxAttempts} მცდელობა გამოყენებულია — ახალი ტესტი აღარ
              იწყება. იხილე სწორი პასუხები ქვემოთ.
            </p>
          ) : (
            <p className="text-sm font-medium text-foreground/70">
              დარჩენილი მცდელობა: {quizState?.remainingAttempts ?? maxAttempts}/
              {maxAttempts}.
            </p>
          )}
        </div>

        <div className="shrink-0">
          {!isLoggedIn ? (
            <Button
              size="lg"
              className="h-12 gap-2 px-6 text-sm font-bold shadow-lg shadow-primary/30"
              nativeButton={false}
              render={<Link href={loginNext} />}
            >
              შესვლა და ქვიზის დაწყება
              <ArrowRight className="size-4" />
            </Button>
          ) : null}

          {isLoggedIn && !isStudent ? (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-950 dark:text-amber-50">
              ამ ანგარიშით პასუხს ვერ გასცემ — საჭიროა სტუდენტი.
            </div>
          ) : null}

          {isStudent && !exhausted ? (
            <Button
              size="lg"
              className="h-12 gap-2 px-6 text-sm font-bold shadow-lg shadow-primary/30"
              disabled={startPending || !canStart}
              onClick={onStartAnswering}
            >
              <Play className="size-4 fill-current" />
              {startPending ? "იწყება..." : "ქვიზის დაწყება"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function PublicQuizBrowse({
  slug,
  studyMode,
  questionNumber,
  onQuestionNumberChange,
  quizState,
  maxAttempts,
  isStudent,
  isLoggedIn,
  loginNext,
  startPending,
  onStartAnswering,
  practiceAttemptsEnabled,
}: {
  slug: string;
  studyMode?: boolean;
  questionNumber: number;
  onQuestionNumberChange: (zeroBasedIndex: number) => void;
  quizState?: QuizPerQuizState;
  maxAttempts: number;
  isStudent: boolean;
  isLoggedIn: boolean;
  loginNext: string;
  startPending: boolean;
  onStartAnswering: () => void;
  practiceAttemptsEnabled: boolean;
}) {
  const { data, isLoading, isError, error } = usePracticeQuiz(slug);

  if (isLoading) {
    return <LoadingFallback message="კითხვები იტვირთება..." />;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "კითხვები ვერ ჩაიტვირთა"}
      </p>
    );
  }

  const maxIndex = Math.max(0, data.questions.length - 1);
  const index = Math.min(Math.max(0, questionNumber - 1), maxIndex);

  return (
    <QuizQuestionBrowser
      quiz={data}
      index={index}
      onIndexChange={onQuestionNumberChange}
      studyMode={studyMode}
      footer={
        practiceAttemptsEnabled ? (
          <AnswerGateBanner
            isStudent={isStudent}
            isLoggedIn={isLoggedIn}
            loginNext={loginNext}
            startPending={startPending}
            quizState={quizState}
            maxAttempts={maxAttempts}
            onStartAnswering={onStartAnswering}
          />
        ) : (
          <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
            სრული გამოცდის სიმულაცია და ქულის დათვლა —{" "}
            <Link
              href="/theory#exam"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              თეორიის გვერდზე
            </Link>
            .
          </div>
        )
      }
    />
  );
}

function QuizAnswerKeyBrowse({
  slug,
  questionNumber,
  onQuestionNumberChange,
}: {
  slug: string;
  questionNumber: number;
  onQuestionNumberChange: (zeroBasedIndex: number) => void;
}) {
  const { data, isLoading, isError, error } = useQuizAnswerKey(slug, true, true);

  if (isLoading) {
    return <LoadingFallback message="სწორი პასუხები იტვირთება..." />;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "პასუხები ვერ ჩაიტვირთა"}
      </p>
    );
  }

  const questions = data.questions;
  const maxIndex = Math.max(0, questions.length - 1);
  const index = Math.min(Math.max(0, questionNumber - 1), maxIndex);
  const current = questions[index];
  if (!current) return null;

  return (
    <div className="space-y-5">
      <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-foreground">
        ყველა მცდელობა გამოყენებულია — ქვემოთ სწორი პასუხები და განმარტებებია.
      </p>
      <QuestionIndexBar
        total={questions.length}
        currentIndex={index}
        onSelect={onQuestionNumberChange}
      />
      <div className="overflow-hidden rounded-3xl border border-emerald-500/25 bg-card shadow-[0_16px_40px_-28px_rgba(16,185,129,0.45)]">
        <div className="flex items-center justify-between gap-3 border-b border-emerald-500/15 bg-emerald-500/10 px-5 py-3">
          <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
            კითხვა {current.sortOrder}/{questions.length}
          </span>
          <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            სწორი პასუხები
          </span>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <h3 className="text-lg font-extrabold leading-snug tracking-tight md:text-xl">
            {current.prompt}
          </h3>
          {current.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.imageUrl}
              alt=""
              className="max-h-64 w-full rounded-2xl object-contain"
            />
          ) : null}
          <div className="grid gap-2.5">
            {current.options.map((option, optionIndex) => {
              const isCorrect = option.id === current.correctOptionId;
              return (
                <div
                  key={option.id}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left",
                    isCorrect
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-border/70 bg-muted/15",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                      isCorrect
                        ? "bg-emerald-500 text-white"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-foreground/90">
                    {option.text}
                    {isCorrect ? (
                      <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        სწორი
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
          {current.explanation?.trim() ? (
            <p className="rounded-2xl bg-muted/40 px-4 py-3 text-sm leading-relaxed text-foreground/85">
              <span className="font-bold">განმარტება: </span>
              {current.explanation}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          className="min-w-28"
          disabled={index === 0}
          onClick={() => onQuestionNumberChange(Math.max(0, index - 1))}
        >
          <ChevronLeft className="size-4" />
          წინა
        </Button>
        <Button
          className="min-w-28"
          disabled={index >= questions.length - 1}
          onClick={() =>
            onQuestionNumberChange(Math.min(questions.length - 1, index + 1))
          }
        >
          შემდეგი
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function QuestionIndexBar({
  total,
  currentIndex,
  answered,
  onSelect,
}: {
  total: number;
  currentIndex: number;
  answered?: boolean[];
  onSelect: (index: number) => void;
}) {
  const [open, setOpen] = useState(true);
  const currentNumber = currentIndex + 1;
  const answeredCount = answered?.filter(Boolean).length;

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-b from-muted/55 to-muted/25 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tabular-nums shadow-sm transition",
              "bg-primary text-primary-foreground ring-2 ring-primary/25",
            )}
          >
            {currentNumber}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-foreground">
              {open ? "კითხვების სია" : `კითხვა ${currentNumber} / ${total}`}
            </p>
            <p className="truncate text-[0.7rem] text-muted-foreground">
              {answered != null && answeredCount != null
                ? `${answeredCount} პასუხი · ${total} სულ`
                : `${total} კითხვა`}
            </p>
          </div>
        </div>
        <CollapsibleTrigger
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all",
            "border-primary/25 bg-background text-primary shadow-sm",
            "hover:border-primary/45 hover:bg-primary/5 active:scale-[0.98]",
            "focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none",
          )}
        >
          {open ? (
            <>
              აკეცვა
              <ChevronUp className="size-3.5 opacity-80" aria-hidden />
            </>
          ) : (
            <>
              გაშლა
              <ChevronDown className="size-3.5 opacity-80" aria-hidden />
            </>
          )}
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="border-t border-primary/10 px-2.5 pt-2 pb-2.5 data-[closed]:animate-out data-[open]:animate-in data-[closed]:fade-out-0 data-[open]:fade-in-0">
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: total }, (_, questionIndex) => {
            const isActive = questionIndex === currentIndex;
            const isAnswered = answered?.[questionIndex];
            return (
              <button
                key={questionIndex}
                type="button"
                onClick={() => onSelect(questionIndex)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-xl text-xs font-bold transition",
                  isActive &&
                    "bg-primary text-primary-foreground shadow-md shadow-primary/30 ring-2 ring-primary/30",
                  !isActive &&
                    isAnswered &&
                    "bg-primary/15 text-primary",
                  !isActive &&
                    !isAnswered &&
                    "bg-background text-muted-foreground hover:bg-primary/10 hover:text-primary",
                )}
              >
                {questionIndex + 1}
              </button>
            );
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function QuizQuestionBrowser({
  quiz,
  index,
  onIndexChange,
  studyMode,
  footer,
}: {
  quiz: PublicQuizDetail;
  index: number;
  onIndexChange: (index: number) => void;
  studyMode?: boolean;
  footer?: ReactNode;
}) {
  const questions = quiz.questions;
  const current = questions[index];

  if (!current) {
    return (
      <p className="rounded-3xl border border-dashed border-primary/20 px-4 py-10 text-center text-sm text-muted-foreground">
        კითხვები ჯერ არ არის.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <QuestionIndexBar
        total={questions.length}
        currentIndex={index}
        onSelect={onIndexChange}
      />

      <div className="overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-[0_16px_40px_-28px_rgba(2,132,199,0.5)]">
        <div className="flex items-center justify-between gap-3 border-b border-primary/10 bg-primary/5 px-5 py-3">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
            კითხვა {current.sortOrder}/{questions.length}
          </span>
          <span className="text-xs font-semibold text-foreground/60">
            {studyMode ? "სწავლის რეჟიმი" : "მხოლოდ ნახვა"}
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <h3 className="text-lg font-extrabold leading-snug tracking-tight md:text-xl">
            {current.prompt}
          </h3>
          {current.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.imageUrl}
              alt=""
              className="max-h-64 w-full rounded-2xl object-contain"
            />
          ) : null}
          <div className="grid gap-2.5">
            {current.options.map((option, optionIndex) => {
              const isCorrect =
                studyMode &&
                current.correctOptionId != null &&
                option.id === current.correctOptionId;
              return (
                <div
                  key={option.id}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left",
                    isCorrect
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-border/70 bg-muted/20",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                      isCorrect
                        ? "bg-emerald-500 text-white"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-foreground/90">
                    {option.text}
                    {isCorrect ? (
                      <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        სწორი
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
          {studyMode && current.explanation?.trim() ? (
            <p className="rounded-2xl bg-muted/40 px-4 py-3 text-sm leading-relaxed text-foreground/85">
              <span className="font-bold">განმარტება: </span>
              {current.explanation}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          className="min-w-28"
          disabled={index === 0}
          onClick={() => onIndexChange(Math.max(0, index - 1))}
        >
          <ChevronLeft className="size-4" />
          წინა
        </Button>
        <Button
          className="min-w-28"
          disabled={index >= questions.length - 1}
          onClick={() =>
            onIndexChange(Math.min(questions.length - 1, index + 1))
          }
        >
          შემდეგი
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {footer}
    </div>
  );
}

function InlineQuizPlayer({
  attemptId,
  onSubmitted,
}: {
  attemptId: string;
  onSubmitted: (result: AttemptResult) => void;
}) {
  const { data, isLoading, isError, error } = useQuizAttempt(attemptId);
  const saveAnswer = useSaveQuizAnswer(attemptId);
  const submitAttempt = useSubmitQuizAttempt(attemptId);
  const [index, setIndex] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const questions = useMemo(() => data?.questions ?? [], [data?.questions]);
  const current = questions[index];
  const progress = useMemo(() => {
    if (!data) return 0;
    return Math.round((data.answeredCount / data.total) * 100);
  }, [data]);
  const answeredFlags = useMemo(
    () => questions.map((question) => Boolean(question.selectedOptionId)),
    [questions],
  );

  if (isLoading) {
    return <LoadingFallback message="ტესტი იტვირთება..." />;
  }

  if (isError || !data || !current) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "მცდელობა ვერ მოიძებნა"}
      </p>
    );
  }

  const unanswered = data.total - data.answeredCount;

  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-2xl border border-primary/10 bg-muted/30 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-foreground/70">პროგრესი</span>
          <span className="tabular-nums font-extrabold text-primary">
            {index + 1}/{data.total}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-background">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs font-medium text-foreground/60">
          პასუხგაცემული: {data.answeredCount}/{data.total}
        </p>
      </div>

      <QuestionIndexBar
        total={questions.length}
        currentIndex={index}
        answered={answeredFlags}
        onSelect={setIndex}
      />

      <div className="overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-[0_16px_40px_-28px_rgba(2,132,199,0.5)]">
        <div className="border-b border-primary/10 bg-primary/5 px-5 py-3">
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
            კითხვა {current.sortOrder}/{data.total}
          </span>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <h3 className="text-lg font-extrabold leading-snug tracking-tight md:text-xl">
            {current.prompt}
          </h3>
          {current.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.imageUrl}
              alt=""
              className="max-h-64 w-full rounded-2xl object-contain"
            />
          ) : null}
          <div className="grid gap-2.5">
            {current.options.map((option, optionIndex) => {
              const selected = current.selectedOptionId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    saveAnswer.mutate({
                      questionId: current.questionId,
                      selectedOptionId: option.id,
                    })
                  }
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition",
                    selected
                      ? "border-primary bg-primary/10 shadow-sm shadow-primary/20"
                      : "border-border/70 bg-muted/20 hover:border-primary/35 hover:bg-primary/5",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    {selected ? (
                      <Check className="size-3.5" />
                    ) : (
                      (OPTION_LETTERS[optionIndex] ?? optionIndex + 1)
                    )}
                  </span>
                  <span className="text-sm leading-relaxed">{option.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          className="min-w-28"
          disabled={index === 0}
          onClick={() => setIndex((value) => Math.max(0, value - 1))}
        >
          <ChevronLeft className="size-4" />
          წინა
        </Button>
        {index < questions.length - 1 ? (
          <Button
            className="min-w-28"
            onClick={() => setIndex((value) => value + 1)}
          >
            შემდეგი
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button className="min-w-28" onClick={() => setConfirmOpen(true)}>
            დასრულება
          </Button>
        )}
      </div>

      <ProfileEditModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="ტესტის დასრულება?"
        description="დასრულების შემდეგ პასუხების შეცვლა აღარ შეიძლება."
        formId="sarchvevi-quiz-finish-form"
        size="sm"
        cancelLabel="გაუქმება"
        submitLabel="დადასტურება"
        isSubmitting={submitAttempt.isPending}
      >
        <form
          id="sarchvevi-quiz-finish-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submitAttempt.mutate(undefined, {
              onSuccess: (result) => {
                setConfirmOpen(false);
                onSubmitted(result);
              },
            });
          }}
        >
          <div
            className={cn(
              "rounded-2xl border px-4 py-4",
              unanswered > 0
                ? "border-amber-500/35 bg-amber-500/10"
                : "border-emerald-500/35 bg-emerald-500/10",
            )}
          >
            <p className="text-sm font-semibold text-foreground">
              {unanswered > 0
                ? `გაქვს ${unanswered} უპასუხო კითხვა`
                : "ყველა კითხვაზე გაცემულია პასუხი"}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              პასუხგაცემული: {data.answeredCount}/{data.total}. დადასტურების
              შემდეგ შედეგი და სწორი პასუხები გამოჩნდება.
            </p>
          </div>
        </form>
      </ProfileEditModal>
    </div>
  );
}

function InlineQuizResult({
  result,
  canRetake = true,
  onRetake,
  retakePending,
  onBack,
  onViewAnswerKey,
  attemptsExhausted,
}: {
  result: AttemptResult;
  canRetake?: boolean;
  onRetake: () => void;
  retakePending: boolean;
  onBack: () => void;
  onViewAnswerKey?: () => void;
  attemptsExhausted?: boolean;
}) {
  const score = Math.round(result.scorePercent);

  return (
    <div className="space-y-6">
      <div className="space-y-4 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-sky-50 via-card to-primary/10 p-6 text-center shadow-[0_16px_40px_-28px_rgba(2,132,199,0.55)] dark:from-sky-950/30">
        <p className="text-sm font-semibold text-foreground/60">შენი ქულა</p>
        <p className="text-5xl font-extrabold text-primary tabular-nums md:text-6xl">
          {score}%
        </p>
        <p className="text-sm font-medium text-foreground/70">
          სწორი:{" "}
          <strong className="text-emerald-600 dark:text-emerald-400">
            {result.correctCount}
          </strong>{" "}
          · არასწორი:{" "}
          <strong className="text-rose-600 dark:text-rose-400">
            {result.incorrectCount}
          </strong>{" "}
          · სულ {result.total}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {canRetake ? (
            <Button
              size="lg"
              className="font-bold shadow-md shadow-primary/25"
              disabled={retakePending}
              onClick={onRetake}
            >
              <RotateCcw className="size-4" />
              თავიდან
            </Button>
          ) : null}
          {attemptsExhausted && onViewAnswerKey ? (
            <Button size="lg" variant="secondary" onClick={onViewAnswerKey}>
              <CheckCircle2 className="size-4" />
              სწორი პასუხები
            </Button>
          ) : null}
          <Button variant="outline" size="lg" onClick={onBack}>
            სია
          </Button>
        </div>
      </div>

      <ul className="space-y-4">
        {result.items.map((item) => (
          <li
            key={item.questionId}
            className={cn(
              "space-y-3 rounded-3xl border p-5",
              item.isCorrect
                ? "border-emerald-500/30 bg-emerald-500/5"
                : "border-rose-500/30 bg-rose-500/5",
            )}
          >
            <div className="flex items-start gap-2">
              {item.isCorrect ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-500" />
              ) : (
                <XCircle className="mt-0.5 size-5 shrink-0 text-rose-500" />
              )}
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold text-muted-foreground">
                  კითხვა {item.sortOrder} ·{" "}
                  <span
                    className={
                      item.isCorrect
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }
                  >
                    {item.isCorrect ? "სწორი" : "არასწორი"}
                  </span>
                </p>
                <p className="font-semibold leading-snug">{item.prompt}</p>
              </div>
            </div>

            <ul className="space-y-1.5">
              {item.options.map((option, optionIndex) => {
                const isSelected = option.id === item.selectedOptionId;
                const isCorrect = option.id === item.correctOptionId;
                return (
                  <li
                    key={option.id}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl border px-3 py-2.5 text-sm",
                      isCorrect && "border-emerald-500/40 bg-emerald-500/10",
                      isSelected &&
                        !isCorrect &&
                        "border-rose-500/40 bg-rose-500/10",
                      !isSelected && !isCorrect && "border-border/60 bg-background/50",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold",
                        isCorrect && "bg-emerald-500 text-white",
                        isSelected &&
                          !isCorrect &&
                          "bg-rose-500 text-white",
                        !isSelected &&
                          !isCorrect &&
                          "bg-muted text-muted-foreground",
                      )}
                    >
                      {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
                    </span>
                    <span className="min-w-0 flex-1 leading-relaxed">
                      {option.text}
                      {isCorrect ? (
                        <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          სწორი
                        </span>
                      ) : null}
                      {isSelected && !isCorrect ? (
                        <span className="ml-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                          შენი პასუხი
                        </span>
                      ) : null}
                      {isSelected && isCorrect ? (
                        <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          შენი პასუხი
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>

            {item.explanation?.trim() ? (
              <p className="rounded-2xl bg-background/70 px-3 py-2.5 text-sm leading-relaxed text-foreground/80">
                <span className="font-bold text-foreground">განმარტება: </span>
                {item.explanation}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="sticky bottom-4 z-10 overflow-hidden rounded-3xl border border-primary/25 bg-card/95 p-5 text-center shadow-[0_16px_40px_-18px_rgba(2,132,199,0.55)] backdrop-blur">
        <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
          საბოლოო ქულა
        </p>
        <p className="mt-1 text-4xl font-extrabold text-primary tabular-nums">
          {score}%
        </p>
        <p className="mt-1 text-sm font-medium text-foreground/70">
          {result.correctCount}/{result.total} სწორი პასუხი
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {canRetake ? (
            <Button
              className="font-bold"
              disabled={retakePending}
              onClick={onRetake}
            >
              <RotateCcw className="size-4" />
              თავიდან
            </Button>
          ) : null}
          {attemptsExhausted && onViewAnswerKey ? (
            <Button variant="secondary" onClick={onViewAnswerKey}>
              სწორი პასუხები
            </Button>
          ) : null}
          <Button variant="outline" onClick={onBack}>
            სია
          </Button>
        </div>
      </div>
    </div>
  );
}
