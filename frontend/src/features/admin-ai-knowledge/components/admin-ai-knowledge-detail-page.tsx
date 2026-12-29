"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";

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
import {
  useAdminAiKnowledgeDocument,
  useArchiveAiKnowledgeDocument,
  useTestAiKnowledgeSearch,
} from "@/features/admin-ai-knowledge/hooks/admin-ai-knowledge";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";

export function AdminAiKnowledgeDetailPage({ slug }: { slug: string }) {
  const { data, isLoading, isError } = useAdminAiKnowledgeDocument(slug);
  const archive = useArchiveAiKnowledgeDocument();
  const testSearch = useTestAiKnowledgeSearch();
  const [query, setQuery] = useState("");

  const doc = data?.document;

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow>
            <Link href="/admin/ai-knowledge" className="hover:underline">
              AI ცოდნა
            </Link>
          </PageEyebrow>
        }
        title={doc?.title ?? slug}
      />

      {isLoading ? <LoadingRow message="იტვირთება…" /> : null}
      {isError ? (
        <p className="text-destructive text-sm">დოკუმენტი ვერ ჩაიტვირთა</p>
      ) : null}

      {doc ? (
        <div className="space-y-4">
          <ContentPanel className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{doc.category}</Badge>
              <Badge variant="secondary">v{doc.version}</Badge>
              <Badge variant="outline">{doc.locale}</Badge>
              <Badge variant="outline">{doc.status}</Badge>
              <Badge variant="outline">{doc.chunkCount} chunk</Badge>
            </div>
            <p className="text-muted-foreground text-sm">
              slug: <code>{doc.slug}</code>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-xl"
                nativeButton={false}
                render={<Link href="/admin/ai-knowledge/new" />}
              >
                ახალი ვერსია (იგივე slug-ით ingest)
              </Button>
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="destructive"
                      className="rounded-xl"
                    />
                  }
                >
                  არქივი
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>დავარქივოთ დოკუმენტი?</AlertDialogTitle>
                    <AlertDialogDescription>
                      ასისტენტი აღარ გამოიყენებს ამ შიგთავსს ძებნაში.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>გაუქმება</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => void archive.mutateAsync(slug)}
                    >
                      არქივი
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </ContentPanel>

          <ContentPanel className="space-y-3">
            <h2 className="text-sm font-semibold">Chunk preview</h2>
            <div className="space-y-2">
              {doc.chunkPreview.map((chunk) => (
                <div
                  key={chunk.chunkIndex}
                  className="rounded-xl border border-border/60 bg-surface-low p-3 text-sm"
                >
                  <p className="text-muted-foreground mb-1 text-xs">
                    #{chunk.chunkIndex}
                  </p>
                  <p className="whitespace-pre-wrap">{chunk.content}</p>
                </div>
              ))}
            </div>
          </ContentPanel>

          <ContentPanel className="space-y-3">
            <h2 className="text-sm font-semibold">ძებნის ტესტი</h2>
            <p className="text-muted-foreground text-xs">
              იგივე როგორც ასისტენტის knowledge.search
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="min-w-[12rem] flex-1 space-y-2">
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
                className="mt-7 rounded-xl"
                disabled={testSearch.isPending || query.trim().length < 2}
                onClick={() =>
                  void testSearch.mutateAsync({
                    query: query.trim(),
                    category: doc.category,
                  })
                }
              >
                {testSearch.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                ტესტი
              </Button>
            </div>
            {testSearch.data?.result.hits.length ? (
              <ul className="space-y-2 text-sm">
                {testSearch.data.result.hits.map((hit, index) => (
                  <li
                    key={index}
                    className="rounded-xl border border-border/60 p-3"
                  >
                    <p className="font-medium">
                      {hit.documentTitle}{" "}
                      <span className="text-muted-foreground text-xs">
                        ({(hit.similarity * 100).toFixed(0)}%)
                      </span>
                    </p>
                    <p className="text-muted-foreground mt-1 line-clamp-3">
                      {hit.content}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
            {testSearch.data && testSearch.data.result.hits.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                შედეგი არ მოიძებნა — სცადე სხვა ფორმულირება ან შეამოწმე შიგთავსი.
              </p>
            ) : null}
          </ContentPanel>
        </div>
      ) : null}
    </PageFrame>
  );
}