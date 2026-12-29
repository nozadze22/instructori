"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  BookOpen,
  ChevronRight,
  Database,
  FileStack,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { useQueryState } from "nuqs";

import { LoadingRow } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { AdminAiKnowledgeChipPicker } from "@/features/admin-ai-knowledge/components/admin-ai-knowledge-option-picker";
import { knowledgeCategoryLabel } from "@/features/admin-ai-knowledge/lib/knowledge-categories";
import { knowledgeListCategoryChips } from "@/features/admin-ai-knowledge/lib/knowledge-meta-options";
import { useAdminAiKnowledgeList } from "@/features/admin-ai-knowledge/hooks/admin-ai-knowledge";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;

function newDocumentHref(listCategory: string) {
  const params = new URLSearchParams();
  if (listCategory !== "all") {
    params.set("category", listCategory);
  }
  const qs = params.toString();
  return `/admin/ai-knowledge/new${qs ? `?${qs}` : ""}`;
}

function statusBadge(status: string) {
  if (status === "READY") {
    return (
      <Badge className="rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">
        მზადაა
      </Badge>
    );
  }
  if (status === "PROCESSING") {
    return (
      <Badge variant="secondary" className="rounded-lg">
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

export function AdminAiKnowledgeListPage() {
  const [q, setQ] = useQueryState(
    "q",
    searchParams.adminAiKnowledgeQ.withOptions(nuqsOpts),
  );
  const [category, setCategory] = useQueryState(
    "cat",
    searchParams.adminAiKnowledgeListCat.withOptions(nuqsOpts),
  );

  const params = useMemo(
    () => ({
      q: q.trim() || undefined,
      category: category === "all" ? undefined : category,
    }),
    [q, category],
  );
  const { data, isLoading, isError, error } = useAdminAiKnowledgeList(params);

  const stats = useMemo(() => {
    const docs = data ?? [];
    const chunks = docs.reduce((sum, d) => sum + d.chunkCount, 0);
    const ready = docs.filter((d) => d.status === "READY").length;
    return { docs: docs.length, chunks, ready };
  }, [data]);

  const showEmpty = !isLoading && !isError && (data?.length ?? 0) === 0;

  return (
    <PageFrame>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<BookOpen className="size-3.5" />}>
            ადმინისტრაცია
          </PageEyebrow>
        }
        title="AI ცოდნა"
        description={
          <>
            ასისტენტის RAG ბაზა — ინფორმაცია იძებნება{" "}
            <code className="bg-muted rounded px-1.5 py-0.5 text-xs">
              knowledge.search
            </code>{" "}
            ინსტრუმენტით. შენახვა: AI Postgres (chunk + embedding).
          </>
        }
        actions={
          <Button
            className="rounded-xl shadow-sm"
            nativeButton={false}
            render={<Link href={newDocumentHref(category)} />}
          >
            <Plus className="size-4" />
            ახალი დოკუმენტი
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<FileStack className="size-4" />}
          label="დოკუმენტები"
          value={isLoading ? "—" : String(stats.docs)}
        />
        <StatCard
          icon={<Database className="size-4" />}
          label="chunk-ების რაოდენობა"
          value={isLoading ? "—" : String(stats.chunks)}
        />
        <StatCard
          icon={<Sparkles className="size-4" />}
          label="მზადა ingest-ისთვის"
          value={isLoading ? "—" : String(stats.ready)}
        />
      </div>

      <ContentPanel className="overflow-hidden p-0">
        <div className="space-y-3 border-b border-border/50 bg-surface-low/80 px-4 py-4 sm:px-5">
          <InputGroup className="h-10 rounded-xl bg-background">
            <InputGroupAddon>
              <Search className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              value={q}
              onChange={(e) => void setQ(e.target.value)}
              placeholder="ძებნა სათაურით ან slug-ით…"
            />
          </InputGroup>
          <AdminAiKnowledgeChipPicker
            value={category}
            onChange={(value) => void setCategory(value)}
            options={knowledgeListCategoryChips}
          />
        </div>

        <div className="p-4 sm:p-5">
          {isLoading ? <LoadingRow message="იტვირთება…" /> : null}
          {isError ? (
            <p className="text-destructive text-sm">
              {(error as Error).message || "ვერ ჩაიტვირთა"}
            </p>
          ) : null}

          {showEmpty ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border/80 bg-linear-to-b from-primary/5 to-transparent px-6 py-16 text-center">
              <span className="bg-primary/10 text-primary flex size-16 items-center justify-center rounded-2xl shadow-sm">
                <BookOpen className="size-8" />
              </span>
              <div className="max-w-md space-y-2">
                <p className="text-lg font-semibold">ცოდნის ბაზა ცარიელია</p>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  დაამატე პირველი დოკუმენტი — მაგ. STOP ნიშანი, გამოცდის წესები ან
                  პლატფორმის FAQ. შეგიძლია ტექსტის ჩაწერა ან{" "}
                  <strong className="text-foreground font-medium">.txt / .md</strong>{" "}
                  ფაილის ატვირთვა.
                </p>
              </div>
              <Button
                className="rounded-xl"
                nativeButton={false}
                render={<Link href={newDocumentHref(category)} />}
              >
                <Plus className="size-4" />
                დოკუმენტის დამატება
              </Button>
            </div>
          ) : null}

          {data && data.length > 0 ? (
            <ul className="divide-y divide-border/50">
              {data.map((doc) => (
                <li key={doc.id}>
                  <Link
                    href={`/admin/ai-knowledge/${encodeURIComponent(doc.slug)}`}
                    className="group flex flex-wrap items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/30 sm:px-3"
                  >
                    <span className="bg-primary/8 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
                      <BookOpen className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold tracking-tight group-hover:text-primary">
                        {doc.title}
                      </p>
                      <p className="text-muted-foreground mt-0.5 font-mono text-xs">
                        {doc.slug}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs sm:hidden">
                        {knowledgeCategoryLabel(doc.category)} · v{doc.version} ·{" "}
                        {doc.chunkCount} chunk
                      </p>
                    </div>
                    <div className="hidden shrink-0 text-sm sm:block sm:w-36">
                      <span className="text-muted-foreground line-clamp-2 text-xs leading-snug">
                        {knowledgeCategoryLabel(doc.category)}
                      </span>
                    </div>
                    <div className="hidden w-14 shrink-0 text-center tabular-nums sm:block">
                      v{doc.version}
                    </div>
                    <div className="hidden w-16 shrink-0 text-center tabular-nums sm:block">
                      {doc.chunkCount}
                    </div>
                    <div className="w-24 shrink-0">
                      {statusBadge(doc.status)}
                    </div>
                    <ChevronRight className="text-muted-foreground size-4 shrink-0 opacity-40 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </ContentPanel>
    </PageFrame>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <ContentPanel className="flex items-center gap-3 p-4 sm:p-5">
      <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        <p className="text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      </div>
    </ContentPanel>
  );
}
