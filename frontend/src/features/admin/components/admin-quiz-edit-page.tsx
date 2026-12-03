"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  CircleDashed,
  ImagePlus,
  Plus,
  Rocket,
  Trash2,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { LoadingFallback } from "@/components/shared/loading";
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
import {
  useAddAdminQuestion,
  useAdminQuiz,
  useArchiveAdminQuiz,
  useDeleteAdminQuestion,
  usePublishAdminQuiz,
  useRemoveAdminQuestionImage,
  useUpdateAdminQuestion,
  useUpdateAdminQuiz,
  useUploadAdminQuestionImage,
} from "@/features/admin/hooks/admin-quizzes";
import {
  adminQuizMetaSchema,
  adminQuizQuestionSchema,
  emptyQuestionValues,
  questionToFormValues,
  type AdminQuizMetaSchema,
  type AdminQuizQuestionSchema,
} from "@/features/admin/schemas/admin-quiz.schema";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "დრაფტი",
  PUBLISHED: "გამოქვეყნებული",
  ARCHIVED: "დაარქივებული",
};

export function AdminQuizEditPage({ quizId }: { quizId: string }) {
  const { data: quiz, isLoading, isError, error } = useAdminQuiz(quizId);
  const updateQuiz = useUpdateAdminQuiz(quizId);
  const publishQuiz = usePublishAdminQuiz(quizId);
  const archiveQuiz = useArchiveAdminQuiz(quizId);
  const addQuestion = useAddAdminQuestion(quizId);
  const updateQuestion = useUpdateAdminQuestion(quizId);
  const deleteQuestion = useDeleteAdminQuestion(quizId);
  const uploadImage = useUploadAdminQuestionImage(quizId);
  const removeImage = useRemoveAdminQuestionImage(quizId);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const metaForm = useForm<AdminQuizMetaSchema>({
    resolver: zodResolver(adminQuizMetaSchema),
    defaultValues: { title: "", description: "" },
    mode: "onSubmit",
  });

  const questionForm = useForm<AdminQuizQuestionSchema>({
    resolver: zodResolver(adminQuizQuestionSchema),
    defaultValues: emptyQuestionValues,
    mode: "onSubmit",
  });

  useEffect(() => {
    if (!quiz) return;
    metaForm.reset({
      title: quiz.title,
      description: quiz.description ?? "",
    });
  }, [quiz, metaForm]);

  const resolvedSelectedId = selectedId ?? quiz?.questions[0]?.id ?? null;

  const selected = useMemo(() => {
    if (!quiz || !resolvedSelectedId) return null;
    return quiz.questions.find((q) => q.id === resolvedSelectedId) ?? null;
  }, [quiz, resolvedSelectedId]);

  useEffect(() => {
    if (!selected) {
      questionForm.reset(emptyQuestionValues);
      return;
    }
    questionForm.reset(questionToFormValues(selected));
  }, [selected, questionForm]);

  if (isLoading) {
    return <LoadingFallback message="ვიქტორინა იტვირთება..." />;
  }

  if (isError || !quiz) {
    return (
      <p className="p-8 text-sm text-destructive">
        {error instanceof Error ? error.message : "ვიქტორინა ვერ მოიძებნა"}
      </p>
    );
  }

  const archived = quiz.status === "ARCHIVED";
  const questionCount = quiz.questions.length;
  const progress = Math.round((questionCount / 20) * 100);
  const canPublish = questionCount === 20;

  const onSaveMeta = metaForm.handleSubmit((values) => {
    updateQuiz.mutate(
      {
        title: values.title,
        description: values.description?.trim() || null,
      },
      {
        onSuccess: (saved) => {
          metaForm.reset({
            title: saved.title,
            description: saved.description ?? "",
          });
        },
      },
    );
  });

  const onSaveQuestion = questionForm.handleSubmit((values) => {
    if (!selected || archived) return;

    updateQuestion.mutate(
      {
        questionId: selected.id,
        data: {
          prompt: values.prompt,
          explanation: values.explanation?.trim() || null,
          options: values.options.map((o) => ({
            sortOrder: o.sortOrder,
            text: o.text,
          })),
          correctOptionSortOrder: values.correctOptionSortOrder,
        },
      },
      {
        onSuccess: () => {
          // შენახვის შემდეგ ფორმა იცლება — შემდეგი კითხვისთვის
          questionForm.reset(emptyQuestionValues);
          setSelectedId(null);
        },
      },
    );
  });

  const addBlankQuestion = () => {
    addQuestion.mutate(
      {
        prompt: `კითხვა ${questionCount + 1}`,
        options: emptyQuestionValues.options.map((o, index) => ({
          sortOrder: o.sortOrder,
          text: `პასუხი ${index + 1}`,
        })),
        correctOptionSortOrder: 0,
      },
      {
        onSuccess: (question) => {
          setSelectedId(question.id);
        },
      },
    );
  };

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<BookOpenCheck className="size-3.5" />}>
            რედაქტირება
          </PageEyebrow>
        }
        title={quiz.title}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge variant="outline">{STATUS_LABEL[quiz.status] ?? quiz.status}</Badge>
            <span className="text-muted-foreground">
              {questionCount}/20 კითხვა · /{quiz.slug}
            </span>
          </span>
        }
        actions={
          <>
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/admin/quizzes" />}
            >
              <ArrowLeft className="size-4" />
              სია
            </Button>
            {!archived ? (
              <>
                <Button
                  variant="outline"
                  disabled={!canPublish || publishQuiz.isPending}
                  onClick={() => publishQuiz.mutate()}
                >
                  <Rocket className="size-4" />
                  გამოქვეყნება
                </Button>
                <Button
                  variant="destructive"
                  disabled={archiveQuiz.isPending}
                  onClick={() => archiveQuiz.mutate()}
                >
                  <Archive className="size-4" />
                  დაარქივება
                </Button>
              </>
            ) : null}
          </>
        }
      />

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ContentPanel className="overflow-hidden p-0">
        <div className="border-b border-white/8 bg-primary/5 px-5 py-3 sm:px-6">
          <p className="text-sm font-semibold text-primary">მეტამონაცემები</p>
          <p className="text-xs text-muted-foreground">
            სათაური და აღწერა სტუდენტების კატალოგში ჩანს
          </p>
        </div>
        <Form {...metaForm}>
          <form onSubmit={onSaveMeta} className="space-y-4 px-5 py-5 sm:px-6" noValidate>
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Controller
                control={metaForm.control}
                name="title"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="quiz-meta-title">სათაური</FieldLabel>
                    <FieldContent>
                      <Input
                        {...field}
                        id="quiz-meta-title"
                        disabled={archived}
                        className="h-11 rounded-xl"
                      />
                      <FieldError errors={[fieldState.error]} />
                    </FieldContent>
                  </Field>
                )}
              />
              <Controller
                control={metaForm.control}
                name="description"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="quiz-meta-description">აღწერა</FieldLabel>
                    <FieldContent>
                      <Textarea
                        {...field}
                        id="quiz-meta-description"
                        disabled={archived}
                        rows={2}
                        className="rounded-xl"
                      />
                      <FieldError errors={[fieldState.error]} />
                    </FieldContent>
                  </Field>
                )}
              />
            </FieldGroup>
            {!archived ? (
              <Button
                type="submit"
                size="sm"
                disabled={updateQuiz.isPending || !metaForm.formState.isDirty}
              >
                {updateQuiz.isPending ? "ინახება..." : "მეტამონაცემების შენახვა"}
              </Button>
            ) : null}
          </form>
        </Form>
      </ContentPanel>

      <div className="grid items-start gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <ContentPanel className="overflow-hidden p-0">
          <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
            <div>
              <p className="text-sm font-semibold">კითხვები</p>
              <p className="text-[11px] text-muted-foreground">
                {questionCount} / 20
              </p>
            </div>
            {!archived && questionCount < 20 ? (
              <Button
                size="sm"
                variant="outline"
                className="rounded-lg"
                disabled={addQuestion.isPending}
                onClick={addBlankQuestion}
              >
                <Plus className="size-4" />
                ახალი
              </Button>
            ) : null}
          </div>
          <ul className="max-h-[36rem] space-y-1 overflow-y-auto p-2">
            {quiz.questions.map((question) => {
              const ready =
                Boolean(question.correctOptionId) &&
                question.options.length === 4 &&
                question.prompt.trim().length > 0;
              return (
                <li key={question.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(question.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                      resolvedSelectedId === question.id
                        ? "bg-primary/15 font-semibold text-primary ring-1 ring-primary/25"
                        : "hover:bg-muted/70",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                        resolvedSelectedId === question.id
                          ? "bg-primary text-on-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {question.sortOrder}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {question.prompt}
                    </span>
                    {ready ? (
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <CircleDashed className="size-3.5 shrink-0 text-amber-500" />
                    )}
                  </button>
                </li>
              );
            })}
            {questionCount === 0 ? (
              <li className="px-3 py-8 text-center text-xs text-muted-foreground">
                ჯერ კითხვები არ არის — დაამატე პირველი.
              </li>
            ) : null}
          </ul>
        </ContentPanel>

        <ContentPanel className="overflow-hidden p-0">
          {!selected ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <BookOpenCheck className="size-7" />
              </div>
              <p className="text-base font-semibold">კითხვა არ არის არჩეული</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                შენახვის შემდეგ ფორმა იცლება. აირჩიე კითხვა სიიდან ან დაამატე
                ახალი.
              </p>
              {!archived && questionCount < 20 ? (
                <Button
                  className="mt-2 rounded-xl"
                  disabled={addQuestion.isPending}
                  onClick={addBlankQuestion}
                >
                  <Plus className="size-4" />
                  კითხვის დამატება
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-white/8 bg-primary/5 px-5 py-4 sm:px-6">
                <div>
                  <p className="text-sm font-semibold text-primary">
                    კითხვა #{selected.sortOrder}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    4 პასუხი · ერთი სწორი · სურათი არასავალდებულოა
                  </p>
                </div>
                {!archived ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    disabled={deleteQuestion.isPending}
                    onClick={() =>
                      deleteQuestion.mutate(selected.id, {
                        onSuccess: () => {
                          questionForm.reset(emptyQuestionValues);
                          setSelectedId(null);
                        },
                      })
                    }
                  >
                    <Trash2 className="size-4" />
                    წაშლა
                  </Button>
                ) : null}
              </div>

              <Form {...questionForm}>
                <form
                  onSubmit={onSaveQuestion}
                  className="space-y-5 px-5 py-5 sm:px-6"
                  noValidate
                >
                  <FieldGroup className="space-y-5">
                    <Controller
                      control={questionForm.control}
                      name="prompt"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="q-prompt">კითხვის ტექსტი</FieldLabel>
                          <FieldContent>
                            <Textarea
                              {...field}
                              id="q-prompt"
                              disabled={archived}
                              rows={3}
                              className="rounded-xl text-base"
                              placeholder="დაწერე კითხვა..."
                            />
                            <FieldError errors={[fieldState.error]} />
                          </FieldContent>
                        </Field>
                      )}
                    />

                    <Controller
                      control={questionForm.control}
                      name="explanation"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="q-explanation">
                            განმარტება{" "}
                            <span className="font-normal text-muted-foreground">
                              (არასავალდებულო)
                            </span>
                          </FieldLabel>
                          <FieldContent>
                            <Textarea
                              {...field}
                              id="q-explanation"
                              disabled={archived}
                              rows={2}
                              className="rounded-xl"
                              placeholder="გამოჩნდება შედეგების გვერდზე"
                            />
                            <FieldDescription>
                              სტუდენტი ამას მხოლოდ ტესტის დასრულების შემდეგ ნახავს.
                            </FieldDescription>
                            <FieldError errors={[fieldState.error]} />
                          </FieldContent>
                        </Field>
                      )}
                    />

                    <div className="space-y-3">
                      <FieldLabel>სურათი</FieldLabel>
                      {selected.imageUrl ? (
                        <div className="relative aspect-video max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-muted/30">
                          <Image
                            src={selected.imageUrl}
                            alt=""
                            fill
                            className="object-contain"
                            sizes="512px"
                          />
                        </div>
                      ) : (
                        <div className="flex max-w-lg items-center justify-center rounded-2xl border border-dashed border-white/15 bg-muted/20 px-4 py-10 text-xs text-muted-foreground">
                          სურათი არ არის ატვირთული
                        </div>
                      )}
                      {!archived ? (
                        <div className="flex flex-wrap gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-card px-3.5 py-2 text-sm font-medium hover:border-primary/30">
                            <ImagePlus className="size-4 text-primary" />
                            ატვირთვა
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                uploadImage.mutate({
                                  questionId: selected.id,
                                  file,
                                });
                                event.target.value = "";
                              }}
                            />
                          </label>
                          {selected.imageUrl ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => removeImage.mutate(selected.id)}
                            >
                              სურათის წაშლა
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <FieldLabel>პასუხები (ზუსტად 4)</FieldLabel>
                        <FieldDescription>
                          მონიშნე სწორი პასუხი რადიო ღილაკით
                        </FieldDescription>
                      </div>
                      <Controller
                        control={questionForm.control}
                        name="correctOptionSortOrder"
                        render={({ field: correctField }) => (
                          <div className="space-y-2">
                            {[0, 1, 2, 3].map((sortOrder) => (
                              <Controller
                                key={sortOrder}
                                control={questionForm.control}
                                name={`options.${sortOrder}.text`}
                                render={({ field, fieldState }) => (
                                  <Field
                                    data-invalid={fieldState.invalid}
                                    className="gap-1.5"
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <input
                                        type="radio"
                                        className="size-4 accent-primary"
                                        name="correct-option"
                                        checked={correctField.value === sortOrder}
                                        disabled={archived}
                                        onChange={() =>
                                          correctField.onChange(sortOrder)
                                        }
                                      />
                                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">
                                        {String.fromCharCode(65 + sortOrder)}
                                      </span>
                                      <Input
                                        {...field}
                                        disabled={archived}
                                        placeholder={`ვარიანტი ${sortOrder + 1}`}
                                        className={cn(
                                          "h-11 rounded-xl",
                                          correctField.value === sortOrder &&
                                            "border-primary/40 bg-primary/5",
                                        )}
                                      />
                                    </div>
                                    <FieldError errors={[fieldState.error]} />
                                  </Field>
                                )}
                              />
                            ))}
                          </div>
                        )}
                      />
                    </div>
                  </FieldGroup>

                  {!archived ? (
                    <div className="flex flex-wrap gap-2 border-t border-white/8 pt-5">
                      <Button
                        type="submit"
                        size="lg"
                        className="h-11 min-w-[10rem] rounded-xl"
                        disabled={updateQuestion.isPending}
                      >
                        {updateQuestion.isPending
                          ? "ინახება..."
                          : "კითხვის შენახვა"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 rounded-xl"
                        onClick={() => {
                          if (!selected) return;
                          questionForm.reset(questionToFormValues(selected));
                        }}
                      >
                        გაუქმება
                      </Button>
                    </div>
                  ) : null}
                </form>
              </Form>
            </>
          )}
        </ContentPanel>
      </div>
    </PageFrame>
  );
}
