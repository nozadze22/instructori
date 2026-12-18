"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  ListOrdered,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateAdminQuiz } from "@/features/admin/hooks/admin-quizzes";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    n: 1,
    title: "სათაური და აღწერა",
    body: "დრაფტი იქმნება ახლა — შემდეგ რედაქტორში გადახვალ.",
  },
  {
    n: 2,
    title: "20 კითხვა",
    body: "თითო კითხვაზე 4 პასუხი და ერთი სწორი ვარიანტი.",
  },
  {
    n: 3,
    title: "გამოქვეყნება",
    body: "ვალიდაციის შემდეგ ტესტი სტუდენტებს გამოჩნდება.",
  },
] as const;

export function AdminQuizCreatePage() {
  const router = useRouter();
  const createQuiz = useCreateAdminQuiz();
  const [number, setNumber] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const numberValue = Number(number);
  const numberOk =
    Number.isInteger(numberValue) && numberValue >= 1 && numberValue <= 30;
  const titleOk = title.trim().length >= 2;
  const canSubmit = numberOk && titleOk && !createQuiz.isPending;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    createQuiz.mutate(
      {
        number: numberValue,
        title: title.trim(),
        description: description.trim() || undefined,
      },
      {
        onSuccess: (quiz) => {
          router.push(`/admin/quizzes/${quiz.id}/edit`);
        },
      },
    );
  };

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<BookOpenCheck className="size-3.5" />}>
            ახალი ვიქტორინა
          </PageEyebrow>
        }
        title="ვიქტორინის შექმნა"
        description="მოკლე სათაური და აღწერა — შემდეგ რედაქტორში დაამატებ 20 კითხვას და გამოაქვეყნებ."
        actions={
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/admin/quizzes" />}
          >
            <ArrowLeft className="size-4" />
            უკან
          </Button>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]">
        <ContentPanel className="overflow-hidden p-0">
          <div className="border-b border-white/8 bg-primary/5 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Sparkles className="size-4" aria-hidden />
              ნაბიჯი 1 / 3 — ძირითადი ინფო
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              სათაური სავალდებულოა. აღწერა სტუდენტებს `/quizzes`-ზე გამოჩნდება.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-6 px-5 py-6 sm:px-6">
            <div className="space-y-2">
              <Label htmlFor="ticket-number" className="text-sm font-semibold">
                ბილეთის ნომერი (1–30)
              </Label>
              <Input
                id="ticket-number"
                type="number"
                min={1}
                max={30}
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                placeholder="მაგ. 1"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-end justify-between gap-3">
                <Label htmlFor="quiz-title" className="text-sm font-semibold">
                  სათაური
                </Label>
                <span
                  className={cn(
                    "text-[11px] tabular-nums",
                    title.trim().length > 160
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {title.trim().length}/160
                </span>
              </div>
              <Input
                id="quiz-title"
                value={title}
                maxLength={160}
                autoFocus
                onChange={(event) => setTitle(event.target.value)}
                placeholder="მაგ. საგზაო ნიშნები — ტესტი 1"
                className="h-12 rounded-xl text-base"
              />
              {!titleOk && title.length > 0 ? (
                <p className="text-xs text-destructive">
                  მინიმუმ 2 სიმბოლო
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-end justify-between gap-3">
                <Label
                  htmlFor="quiz-description"
                  className="text-sm font-semibold"
                >
                  აღწერა{" "}
                  <span className="font-normal text-muted-foreground">
                    (არასავალდებულო)
                  </span>
                </Label>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {description.trim().length}/2000
                </span>
              </div>
              <Textarea
                id="quiz-description"
                value={description}
                maxLength={2000}
                onChange={(event) => setDescription(event.target.value)}
                rows={5}
                placeholder="მოკლე აღწერა სტუდენტებისთვის — რას მოიცავს ტესტი"
                className="min-h-28 rounded-xl resize-y"
              />
            </div>

            <div className="rounded-xl border border-dashed border-white/12 bg-muted/20 px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground">
                გადახედვა
              </p>
              <p className="mt-1 text-base font-bold text-foreground">
                {title.trim() || "სათაური აქ გამოჩნდება"}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {description.trim() || "აღწერა ჯერ ცარიელია."}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                nativeButton={false}
                render={<Link href="/admin/quizzes" />}
              >
                გაუქმება
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={!canSubmit}
                className="h-12 min-w-[12rem] rounded-xl"
              >
                {createQuiz.isPending ? (
                  "იქმნება..."
                ) : (
                  <>
                    შექმნა და რედაქტირება
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </ContentPanel>

        <aside className="space-y-4">
          <ContentPanel className="space-y-4">
            <p className="text-sm font-semibold text-foreground">როგორ მუშაობს</p>
            <ol className="space-y-3">
              {STEPS.map((step) => (
                <li
                  key={step.n}
                  className={cn(
                    "flex gap-3 rounded-xl border px-3 py-3",
                    step.n === 1
                      ? "border-primary/25 bg-primary/8"
                      : "border-white/8 bg-muted/15",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
                      step.n === 1
                        ? "bg-primary text-on-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {step.n}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </ContentPanel>

          <ContentPanel className="space-y-3">
            <p className="text-sm font-semibold">შემოწმების წესები</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <ListOrdered className="mt-0.5 size-4 shrink-0 text-primary" />
                ზუსტად 20 კითხვა გამოქვეყნებამდე
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                თითო კითხვაზე 4 პასუხი, ერთი სწორი
              </li>
              <li className="flex gap-2">
                <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
                სურათი და განმარტება არასავალდებულოა
              </li>
            </ul>
          </ContentPanel>
        </aside>
      </div>
    </PageFrame>
  );
}
