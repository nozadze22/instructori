"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  FileText,
  Loader2,
  Pencil,
  Trash2,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminAiKnowledgeDocument,
  useArchiveAiKnowledgeDocument,
  useDeleteAiKnowledgeDocument,
  useIngestAiKnowledgeDocument,
  useTestAiKnowledgeSearch,
} from "@/features/admin-ai-knowledge/hooks/admin-ai-knowledge";
import {
  knowledgeCategoryLabel,
  knowledgeFormatLabel,
  type AiKnowledgeCategory,
} from "@/features/admin-ai-knowledge/lib/knowledge-categories";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

function statusBadge(status: string) {
  if (status === "READY") {
    return (
      <Badge className="rounded-lg bg-emerald-500/15 text-emerald-800">
        მზადაა
      </Badge>
    );
  }
  if (status === "PROCESSING") {
    return (
      <Badge variant="secondary" className="rounded-lg">
        <Loader2 className="size-3 animate-spin" />
        მუშავდება
      </Badge>
    );
  }
  if (status === "ARCHIVED") {
    return (
      <Badge variant="outline" className="rounded-lg">
        არქივი
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="rounded-lg">
      {status}
    </Badge>
  );
}

export function AdminAiKnowledgeDetailPage({ slug }: { slug: string }) {
  const router = useRouter();
  const { data, isLoading, isError } = useAdminAiKnowledgeDocument(slug);
  const ingest = useIngestAiKnowledgeDocument();
  const archive = useArchiveAiKnowledgeDocument();
  const remove = useDeleteAiKnowledgeDocument();
  const testSearch = useTestAiKnowledgeSearch();

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const doc = data?.document;

  useEffect(() => {
    if (!doc || editing) return;
    setEditTitle(doc.title);
    setEditContent(doc.fullContent);
  }, [doc, editing]);

  const onSaveEdit = async () => {
    if (!doc) return;
    const trimmed = editContent.trim();
    if (editTitle.trim().length < 2 || trimmed.length < 8) return;

    await ingest.mutateAsync({
      title: editTitle.trim(),
      slug: doc.slug,
      category: doc.category as AiKnowledgeCategory,
      format: doc.format,
      locale: doc.locale,
      rawContent: trimmed,
      ...(doc.sourceFileName
        ? { metadata: { sourceFileName: doc.sourceFileName } }
        : {}),
    });
    setEditing(false);
  };

  const onArchive = async () => {
    await archive.mutateAsync(slug);
    router.push("/admin/ai-knowledge");
  };

  const onDelete = async () => {
    await remove.mutateAsync(slug);
    router.push("/admin/ai-knowledge");
  };

  const updatedLabel = doc
    ? new Intl.DateTimeFormat("ka-GE", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(doc.updatedAt))
    : null;

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<BookOpen className="size-3.5" />}>
            <Link href="/admin/ai-knowledge" className="hover:underline">
              AI ცოდნა
            </Link>
          </PageEyebrow>
        }
        title={doc?.title ?? slug}
        description={
          doc ? (
            <>
              {knowledgeCategoryLabel(doc.category)} ·{" "}
              {knowledgeFormatLabel(doc.format)} · განახლება: {updatedLabel}
            </>
          ) : undefined
        }
      />

      {isLoading ? <LoadingRow message="იტვირთება…" /> : null}
      {isError ? (
        <p className="text-destructive text-sm">დოკუმენტი ვერ ჩაიტვირთა</p>
      ) : null}

      {doc ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)]">
          <div className="space-y-4">
            <ContentPanel className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-2">
                {statusBadge(doc.status)}
                <Badge variant="outline" className="rounded-lg">
                  v{doc.version}
                </Badge>
                <Badge variant="outline" className="rounded-lg">
                  {doc.chunkCount} chunk
                </Badge>
                <Badge variant="outline" className="rounded-lg">
                  {doc.locale}
                </Badge>
              </div>

              {doc.sourceFileName ? (
                <div className="bg-primary/5 flex items-center gap-3 rounded-xl border border-primary/15 px-4 py-3">
                  <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
                    <FileText className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">
                      ატვირთული ფაილი
                    </p>
                    <p className="truncate font-mono text-sm">
                      {doc.sourceFileName}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">
                  ფაილი არ არის — შიგთავსი ხელით ჩაიწერა.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {!editing ? (
                  <Button
                    type="button"
                    className="rounded-xl"
                    onClick={() => setEditing(true)}
                    disabled={doc.status === "PROCESSING"}
                  >
                    <Pencil className="size-4" />
                    რედაქტირება
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      className="rounded-xl"
                      disabled={ingest.isPending}
                      onClick={() => void onSaveEdit()}
                    >
                      {ingest.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : null}
                      შენახვა (ახალი ვერსია)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() => {
                        setEditing(false);
                        setEditTitle(doc.title);
                        setEditContent(doc.fullContent);
                      }}
                    >
                      გაუქმება
                    </Button>
                  </>
                )}
              </div>
            </ContentPanel>

            <ContentPanel className="space-y-3 p-5">
              <h2 className="text-sm font-semibold">
                {editing ? "შიგთავსის რედაქტირება" : "შიგთავსი"}
              </h2>
              {editing ? (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="edit-title">სათაური</Label>
                    <Input
                      id="edit-title"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={16}
                    className="min-h-[20rem] resize-y rounded-xl font-mono text-sm leading-relaxed"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  {doc.chunkPreview.map((chunk) => (
                    <div
                      key={chunk.chunkIndex}
                      className="rounded-xl border border-border/60 bg-surface-low p-3 text-sm"
                    >
                      <p className="text-muted-foreground mb-1 text-xs">
                        chunk #{chunk.chunkIndex}
                      </p>
                      <p className="whitespace-pre-wrap">{chunk.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </ContentPanel>
          </div>

          <aside className="space-y-4">
            <ContentPanel className="space-y-3 p-5">
              <h2 className="text-sm font-semibold">ძებნის ტესტი</h2>
              <p className="text-muted-foreground text-xs">
                იგივე რაც ასისტენტის knowledge.search
              </p>
              <div className="space-y-2">
                <Label htmlFor="search-query">კითხვა</Label>
                <Input
                  id="search-query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="rounded-xl"
                  placeholder="მაგ. STOP ნიშანი"
                />
              </div>
              <Button
                type="button"
                className="w-full rounded-xl"
                disabled={testSearch.isPending || query.trim().length < 2}
                onClick={() =>
                  void testSearch.mutateAsync({
                    query: query.trim(),
                    category: doc.category as AiKnowledgeCategory,
                  })
                }
              >
                {testSearch.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                ტესტი
              </Button>
              {testSearch.data?.result.hits.length ? (
                <ul className="space-y-2 text-sm">
                  {testSearch.data.result.hits.map((hit, index) => (
                    <li
                      key={index}
                      className="rounded-xl border border-border/60 p-3"
                    >
                      <p className="font-medium">
                        {(hit.similarity * 100).toFixed(0)}% შესაბამისობა
                      </p>
                      <p className="text-muted-foreground mt-1 line-clamp-4 text-xs">
                        {hit.content}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </ContentPanel>

            <ContentPanel className="space-y-3 p-5">
              <h2 className="text-destructive text-sm font-semibold">
                საშიში ზონა
              </h2>
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-xl"
                    />
                  }
                >
                  არქივი (ასისტენტი აღარ იყენებს)
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>დავარქივოთ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      შიგთავსი ძებნაში აღარ გამოჩნდება, მაგრამ ისტორია დარჩება.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>გაუქმება</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void onArchive()}>
                      არქივი
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full rounded-xl"
                    />
                  }
                >
                  <Trash2 className="size-4" />
                  სრული წაშლა
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>წავშალოთ დოკუმენტი?</AlertDialogTitle>
                    <AlertDialogDescription>
                      ყველა ვერსია, chunk და embedding წაიშლება. ეს უკან აღდგენა
                      არ უნდა იყოს საჭირო.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>გაუქმება</AlertDialogCancel>
                    <AlertDialogAction
                      className={cn("bg-destructive text-white")}
                      onClick={() => void onDelete()}
                    >
                      წაშლა
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </ContentPanel>
          </aside>
        </div>
      ) : null}
    </PageFrame>
  );
}