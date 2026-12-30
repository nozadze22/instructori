"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useQueryStates } from "nuqs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminAiKnowledgeContentInput } from "@/features/admin-ai-knowledge/components/admin-ai-knowledge-content-input";
import { AdminAiKnowledgeOptionPicker } from "@/features/admin-ai-knowledge/components/admin-ai-knowledge-option-picker";
import {
  knowledgeCategoryLabel,
  knowledgeFormatLabel,
  type AiKnowledgeCategory,
  type AiKnowledgeFormat,
} from "@/features/admin-ai-knowledge/lib/knowledge-categories";
import {
  knowledgeCategoryOptions,
  knowledgeFormatOptions,
} from "@/features/admin-ai-knowledge/lib/knowledge-meta-options";
import { buildAutoDocumentSlug } from "@/features/admin-ai-knowledge/lib/slug-from-title";
import { useIngestAiKnowledgeDocument } from "@/features/admin-ai-knowledge/hooks/admin-ai-knowledge";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;

export function AdminAiKnowledgeCreatePage() {
  const router = useRouter();
  const ingest = useIngestAiKnowledgeDocument();
  const [title, setTitle] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);

  const [urlState, setUrlState] = useQueryStates(
    {
      category: searchParams.adminAiKnowledgeDocCat.withOptions(nuqsOpts),
      format: searchParams.adminAiKnowledgeDocFormat.withOptions(nuqsOpts),
      input: searchParams.adminAiKnowledgeInput.withOptions(nuqsOpts),
    },
    nuqsOpts,
  );

  const category = urlState.category as AiKnowledgeCategory;
  const format = urlState.format as AiKnowledgeFormat;

  const autoSlug = useMemo(
    () => buildAutoDocumentSlug(title),
    [title],
  );

  const charCount = rawContent.length;
  const canSubmit =
    title.trim().length >= 2 &&
    rawContent.trim().length >= 8 &&
    !ingest.isPending;

  const previewSnippet = useMemo(() => {
    const trimmed = rawContent.trim();
    if (!trimmed) return "შიგთავსი ჯერ ცარიელია.";
    return trimmed.length > 220 ? `${trimmed.slice(0, 217)}…` : trimmed;
  }, [rawContent]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    const slug = buildAutoDocumentSlug(title);
    const body = {
      title: title.trim(),
      slug,
      category,
      format,
      locale: "ka-GE",
      ...(sourceFileName
        ? { metadata: { sourceFileName } }
        : {}),
      rawContent:
        format === "FAQ" && !rawContent.trim().startsWith("{")
          ? JSON.stringify({
              items: [{ question: title.trim(), answer: rawContent.trim() }],
            })
          : rawContent,
    };
    const result = await ingest.mutateAsync(body);
    router.push(
      `/admin/ai-knowledge/${encodeURIComponent(result.result.slug)}`,
    );
  };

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
        title="ახალი დოკუმენტი"
        description="სათაური, კატეგორია და შიგთავსი — slug და ვერსია სისტემა თავად ქმნის ingest-ისას."
        actions={
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/admin/ai-knowledge" />}
            className="rounded-xl"
          >
            <ArrowLeft className="size-4" />
            უკან
          </Button>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(15rem,0.85fr)]">
        <ContentPanel className="overflow-hidden p-0">
          <div className="border-b border-border/50 bg-primary/5 px-5 py-4 sm:px-6">
            <CardStrip
              icon={<Sparkles className="size-4" />}
              title="შიგთავსის ingest"
              subtitle="იგივე slug-ზე ახალი შიგთავსი = ახალი ვერსია — ხელით ID არ სჭირდება."
            />
          </div>

          <form className="space-y-6 px-5 py-6 sm:px-6" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-semibold">
                სათაური
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 rounded-xl text-base"
                placeholder="მაგ. STOP ნიშანი"
              />
              {title.trim().length >= 2 ? (
                <p className="text-muted-foreground text-[11px]">
                  სისტემური მისამართი (slug):{" "}
                  <code className="text-foreground/90 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                    {autoSlug || "…"}
                  </code>
                </p>
              ) : (
                <p className="text-muted-foreground text-[11px]">
                  slug ავტომატურად დაიგენერირდება სათაურის ქართული→ლათინური
                  ტრანსლიტერაციით.
                </p>
              )}
            </div>

            <AdminAiKnowledgeOptionPicker
              label="კატეგორია"
              hint="ასისტენტი ხშირად ამ კატეგორიით ფილტრავს ძებნას."
              value={category}
              onChange={(value) => void setUrlState({ category: value })}
              options={knowledgeCategoryOptions}
              columns={2}
            />

            <AdminAiKnowledgeOptionPicker
              label="ფორმატი"
              value={format}
              onChange={(value) => void setUrlState({ format: value })}
              options={knowledgeFormatOptions}
              columns={3}
            />

            <AdminAiKnowledgeContentInput
              format={format}
              value={rawContent}
              onChange={setRawContent}
              onFormatHint={(next) => void setUrlState({ format: next })}
              contentTab={urlState.input}
              onContentTabChange={(tab) => void setUrlState({ input: tab })}
              onSourceFileNameChange={setSourceFileName}
            />

            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-3">
              <p className="text-muted-foreground text-xs font-medium">
                გადახედვა
              </p>
              <p className="mt-1 text-base font-bold">
                {title.trim() || "სათაური აქ გამოჩნდება"}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {knowledgeCategoryLabel(category)} ·{" "}
                {knowledgeFormatLabel(format)} · ka-GE
                {autoSlug ? (
                  <>
                    {" "}
                    · <span className="font-mono">{autoSlug}</span>
                  </>
                ) : null}
              </p>
              <p className="text-muted-foreground mt-2 line-clamp-3 whitespace-pre-wrap text-sm">
                {previewSnippet}
              </p>
              <p className="text-muted-foreground mt-2 text-[11px] tabular-nums">
                {charCount.toLocaleString("ka-GE")} სიმბოლო
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border/50 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                className="rounded-xl"
                nativeButton={false}
                render={<Link href="/admin/ai-knowledge" />}
              >
                გაუქმება
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={!canSubmit}
                className="h-12 min-w-[12rem] rounded-xl"
              >
                {ingest.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    შენახვა და ingest
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </ContentPanel>

        <aside className="space-y-4">
          <ContentPanel className="space-y-3 p-5">
            <div className="text-primary flex items-center gap-2 text-sm font-semibold">
              <Layers className="size-4" />
              როგორ მუშაობს
            </div>
            <ul className="text-muted-foreground space-y-2 text-sm leading-relaxed">
              <li>1. ტექსტი იშლება პატარა chunk-ებად.</li>
              <li>2. თითო chunk-ს ექმნება embedding (ვექტორი).</li>
              <li>3. ასისტენტი კითხვაზე ეძებს მსგავს chunk-ებს.</li>
            </ul>
          </ContentPanel>
          <ContentPanel className="border-primary/15 bg-primary/5 space-y-2 p-5">
            <p className="text-sm font-semibold">ფაილები</p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              ახლა შეგიძლია <strong className="text-foreground">.txt</strong>,{" "}
              <strong className="text-foreground">.md</strong> და FAQ{" "}
              <strong className="text-foreground">.json</strong>. PDF და Word
              მალე დაემატება სერვერზე გაშლით.
            </p>
          </ContentPanel>
        </aside>
      </div>
    </PageFrame>
  );
}

function CardStrip({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <div className="text-primary flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </div>
      <p className="text-muted-foreground mt-1 text-xs">{subtitle}</p>
    </div>
  );
}