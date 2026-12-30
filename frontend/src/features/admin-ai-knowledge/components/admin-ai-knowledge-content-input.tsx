"use client";

import { useCallback, useRef, useState } from "react";
import { FileText, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { AiKnowledgeFormat } from "@/features/admin-ai-knowledge/lib/knowledge-categories";
import { cn } from "@/lib/utils";

const TEXT_EXTENSIONS = new Set(["txt", "md", "markdown", "json"]);

type ContentTab = "paste" | "file";

type AdminAiKnowledgeContentInputProps = {
  format: AiKnowledgeFormat;
  value: string;
  onChange: (value: string) => void;
  onFormatHint?: (format: AiKnowledgeFormat) => void;
  contentTab: ContentTab;
  onContentTabChange: (tab: ContentTab) => void;
  onSourceFileNameChange?: (fileName: string | null) => void;
};

export function AdminAiKnowledgeContentInput({
  format,
  value,
  onChange,
  onFormatHint,
  contentTab,
  onContentTabChange,
  onSourceFileNameChange,
}: AdminAiKnowledgeContentInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const ingestFile = useCallback(
    async (file: File) => {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext === "pdf" || ext === "docx" || ext === "doc") {
        toast.info(
          "PDF და Word მალე დაემატება — ახლა ჩასვი .txt ან .md, ან ჩაწერე ტექსტად.",
        );
        return;
      }
      if (!TEXT_EXTENSIONS.has(ext)) {
        toast.error("მხოლოდ .txt, .md ან .json (FAQ) ფაილები.");
        return;
      }
      if (file.size > 512_000) {
        toast.error("ფაილი ძალიან დიდია (მაქს. ~500KB).");
        return;
      }

      setReading(true);
      try {
        const text = await file.text();
        onChange(text);
        setFileName(file.name);
        onSourceFileNameChange?.(file.name);
        if (ext === "md" || ext === "markdown") {
          onFormatHint?.("MARKDOWN");
        } else if (ext === "json") {
          onFormatHint?.("FAQ");
        } else {
          onFormatHint?.("TEXT");
        }
        toast.success(`ფაილი ჩაიტვირთა: ${file.name}`);
      } catch {
        toast.error("ფაილის წაკითხვა ვერ მოხერხდა.");
      } finally {
        setReading(false);
      }
    },
    [onChange, onFormatHint, onSourceFileNameChange],
  );

  const onFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void ingestFile(file);
    event.target.value = "";
  };

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void ingestFile(file);
  };

  const clearFile = () => {
    setFileName(null);
    onSourceFileNameChange?.(null);
    onChange("");
  };

  const placeholder =
    format === "FAQ"
      ? 'პასუხის ტექსტი ან FAQ JSON: {"items":[{"question":"…","answer":"…"}]}'
      : "ჩასვი ან დაწერე ინფორმაცია ქართულად…";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="knowledge-content" className="text-sm font-semibold">
          შიგთავსი
        </Label>
        {fileName ? (
          <span className="text-muted-foreground flex max-w-[14rem] items-center gap-1 truncate text-xs">
            <FileText className="size-3.5 shrink-0" />
            {fileName}
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="size-6 shrink-0"
              onClick={clearFile}
            >
              <X className="size-3" />
              <span className="sr-only">გასუფთავება</span>
            </Button>
          </span>
        ) : null}
      </div>

      <Tabs
        value={contentTab}
        onValueChange={(v) => onContentTabChange((v ?? "paste") as ContentTab)}
        className="gap-3"
      >
        <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl bg-surface-lowest/70 p-1">
          <TabsTrigger value="paste" className="rounded-lg text-sm">
            ტექსტი
          </TabsTrigger>
          <TabsTrigger value="file" className="rounded-lg text-sm">
            ფაილი
          </TabsTrigger>
        </TabsList>

        <TabsContent value="paste" className="mt-0">
          <Textarea
            id="knowledge-content"
            value={value}
            onChange={(e) => {
              setFileName(null);
              onSourceFileNameChange?.(null);
              onChange(e.target.value);
            }}
            rows={14}
            className="min-h-[18rem] resize-y rounded-xl font-mono text-sm leading-relaxed"
            placeholder={placeholder}
          />
        </TabsContent>

        <TabsContent value="file" className="mt-0 space-y-3">
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.md,.markdown,.json,text/plain,text/markdown,application/json"
            className="sr-only"
            onChange={onFileInput}
          />
          <button
            type="button"
            disabled={reading}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors",
              dragOver
                ? "border-primary bg-primary/5"
                : "border-border/80 bg-muted/15 hover:border-primary/40 hover:bg-muted/25",
            )}
          >
            {reading ? (
              <Loader2 className="text-primary size-10 animate-spin" />
            ) : (
              <span className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-2xl">
                <FileUp className="size-7" />
              </span>
            )}
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                გადაიტანე ფაილი ან დააკლიკე ასატვირთად
              </p>
              <p className="text-muted-foreground text-xs leading-relaxed">
                ახლა: .txt, .md, .json — PDF / Word{" "}
                <span className="text-foreground/80">მალე</span>
              </p>
            </div>
          </button>
          {value.trim() ? (
            <Textarea
              readOnly
              value={value}
              rows={8}
              className="rounded-xl bg-surface-low font-mono text-xs leading-relaxed"
            />
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}