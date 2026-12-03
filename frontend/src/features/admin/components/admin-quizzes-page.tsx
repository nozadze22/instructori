"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Archive,
  ArrowUpRight,
  BookOpenCheck,
  CircleDashed,
  ClipboardList,
  Plus,
  Rocket,
  Trash2,
  Users,
} from "lucide-react";

import { LoadingRow } from "@/components/shared/loading";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdminQuizListItem } from "@/features/admin/api/admin-quizzes";
import {
  useAdminQuizzes,
  useDeleteAdminQuiz,
} from "@/features/admin/hooks/admin-quizzes";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
  StatTile,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const statusLabel: Record<string, string> = {
  DRAFT: "დრაფტი",
  PUBLISHED: "გამოქვეყნებული",
  ARCHIVED: "დაარქივებული",
};

const statusBadgeClass: Record<string, string> = {
  DRAFT:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  PUBLISHED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  ARCHIVED: "border-white/15 bg-muted text-muted-foreground",
};

function StatusIcon({ status }: { status: string }) {
  if (status === "PUBLISHED") return <Rocket className="size-3.5" />;
  if (status === "ARCHIVED") return <Archive className="size-3.5" />;
  return <CircleDashed className="size-3.5" />;
}

export function AdminQuizzesPage() {
  const router = useRouter();
  const { data = [], isLoading, isError, error } = useAdminQuizzes();
  const deleteQuiz = useDeleteAdminQuiz();
  const [pendingDelete, setPendingDelete] = useState<AdminQuizListItem | null>(
    null,
  );

  const stats = useMemo(() => {
    const published = data.filter((q) => q.status === "PUBLISHED").length;
    const attempts = data.reduce((sum, q) => sum + q._count.attempts, 0);
    return { published, attempts, total: data.length };
  }, [data]);

  const openEdit = (id: string) => {
    router.push(`/admin/quizzes/${id}/edit`);
  };

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<BookOpenCheck className="size-3.5" />}>
            ვიქტორინები
          </PageEyebrow>
        }
        title="ვიქტორინების მართვა"
        description="შექმენი 20-კითხვიანი ტესტები, გამოაქვეყნე და დაარქივე. ბარათზე დაწკაპუნებით გადახვალ კითხვებზე."
        actions={
          <Button
            size="lg"
            className="h-11 rounded-xl"
            render={<Link href="/admin/quizzes/create" />}
          >
            <Plus className="size-4" />
            ახალი ვიქტორინა
          </Button>
        }
      />

      {!isLoading && data.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile
            label="სულ"
            value={stats.total}
            icon={<ClipboardList className="size-5" />}
          />
          <StatTile
            label="გამოქვეყნებული"
            value={stats.published}
            icon={<Rocket className="size-5" />}
          />
          <StatTile
            label="მცდელობები"
            value={stats.attempts}
            icon={<Users className="size-5" />}
          />
        </div>
      ) : null}

      <ContentPanel className="overflow-hidden p-0">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6">
          <p className="text-sm font-semibold">ყველა ვიქტორინა</p>
          <p className="text-xs text-muted-foreground">
            სათაურზე ან ბარათზე დაწკაპუნება → კითხვების რედაქტორი
          </p>
        </div>

        <div className="p-4 sm:p-5">
          {isLoading ? <LoadingRow message="იტვირთება..." /> : null}
          {isError ? (
            <p className="text-sm text-destructive">
              {error instanceof Error ? error.message : "შეცდომა"}
            </p>
          ) : null}
          {!isLoading && !isError && data.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <BookOpenCheck className="size-7" />
              </div>
              <p className="font-semibold">ვიქტორინები ჯერ არ არის</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                შექმენი პირველი ტესტი და დაამატე 20 კითხვა.
              </p>
              <Button
                className="mt-1 rounded-xl"
                render={<Link href="/admin/quizzes/create" />}
              >
                <Plus className="size-4" />
                შექმნა
              </Button>
            </div>
          ) : null}

          {!isLoading && data.length > 0 ? (
            <ul className="grid gap-3">
              {data.map((quiz) => {
                const progress = Math.min(
                  100,
                  Math.round((quiz._count.questions / 20) * 100),
                );
                const ready = quiz._count.questions === 20;

                return (
                  <li key={quiz.id}>
                    <div
                      role="link"
                      tabIndex={0}
                      onClick={() => openEdit(quiz.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openEdit(quiz.id);
                        }
                      }}
                      className={cn(
                        "group cursor-pointer rounded-2xl border border-white/10 bg-card/80 p-4 shadow-sm transition-all",
                        "hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md hover:ring-1 hover:ring-primary/15",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      )}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                "gap-1",
                                statusBadgeClass[quiz.status],
                              )}
                            >
                              <StatusIcon status={quiz.status} />
                              {statusLabel[quiz.status] ?? quiz.status}
                            </Badge>
                            {ready ? (
                              <Badge
                                variant="outline"
                                className="border-primary/20 bg-primary/8 text-primary"
                              >
                                მზადაა
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-amber-700"
                              >
                                {quiz._count.questions}/20 კითხვა
                              </Badge>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-base font-bold tracking-tight text-foreground group-hover:text-primary">
                              {quiz.title}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              /{quiz.slug}
                            </p>
                          </div>

                          <div className="max-w-md space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>კითხვები</span>
                              <span className="tabular-nums font-medium">
                                {quiz._count.questions}/20
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  ready ? "bg-emerald-500" : "bg-primary",
                                )}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>

                          <p className="text-xs text-muted-foreground">
                            მცდელობები:{" "}
                            <span className="font-semibold text-foreground">
                              {quiz._count.attempts}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch lg:flex-row">
                          <Button
                            size="sm"
                            className="rounded-xl"
                            onClick={(event) => {
                              event.stopPropagation();
                              openEdit(quiz.id);
                            }}
                          >
                            კითხვები
                            <ArrowUpRight className="size-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="rounded-xl"
                            disabled={
                              deleteQuiz.isPending &&
                              pendingDelete?.id === quiz.id
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              setPendingDelete(quiz);
                            }}
                          >
                            <Trash2 className="size-3.5" />
                            წაშლა
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </ContentPanel>

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ვიქტორინის წაშლა?</AlertDialogTitle>
            <AlertDialogDescription>
              „{pendingDelete?.title}“ სამუდამოდ წაიშლება კითხვებითა და
              მცდელობებით ერთად. ეს მოქმედება შეუქცევადია.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteQuiz.isPending}>
              გაუქმება
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteQuiz.isPending || !pendingDelete}
              onClick={(event) => {
                event.preventDefault();
                if (!pendingDelete) return;
                deleteQuiz.mutate(pendingDelete.id, {
                  onSuccess: () => setPendingDelete(null),
                });
              }}
            >
              {deleteQuiz.isPending ? "იშლება..." : "წაშლა"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageFrame>
  );
}
