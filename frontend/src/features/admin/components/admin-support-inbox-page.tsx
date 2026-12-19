"use client";

import { useMemo, useState } from "react";
import {
  Headphones,
  Inbox,
  Mail,
  MessageSquareText,
  Search,
  UserRound,
} from "lucide-react";

import type {
  AdminContactFilter,
  AdminContactItem,
} from "@/features/admin/api/contacts";
import { useAdminContacts } from "@/features/admin/hooks/admin-contacts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const channelTabs: { value: AdminContactFilter; label: string }[] = [
  { value: "support", label: "ინსტრუქტორი" },
  { value: "public", label: "კონტაქტი" },
  { value: "all", label: "ყველა" },
];

function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function previewBody(text: string, max = 120) {
  const line = text.trim().split("\n").find(Boolean) ?? text;
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

export function AdminSupportInboxPage() {
  const [channel, setChannel] = useState<AdminContactFilter>("support");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading, refetch, isFetching } = useAdminContacts(channel);

  const items = useMemo(() => data?.items ?? [], [data?.items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q),
    );
  }, [items, query]);

  const selected =
    filtered.find((item) => item.id === selectedId) ??
    filtered[0] ??
    null;

  return (
    <PageFrame ambient={false}>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<Headphones className="size-3.5" />}>
            მხარდაჭერა
          </PageEyebrow>
        }
        title="მოთხოვნები"
        description="ინსტრუქტორების support ფორმიდან და საჯარო კონტაქტიდან შემოსული შეტყობინებები."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            განახლება
          </Button>
        }
      />

      <ContentPanel bodyClassName="p-0 overflow-hidden">
        <div className="flex flex-col gap-0 lg:min-h-[min(72vh,720px)] lg:flex-row">
          <div className="flex min-h-0 flex-col border-b border-white/8 lg:w-[min(100%,380px)] lg:border-r lg:border-b-0">
            <div className="space-y-3 border-b border-white/8 p-4">
              <InputGroup className="h-10 rounded-xl border-white/10 bg-surface-lowest/90">
                <InputGroupAddon>
                  <Search className="size-4" />
                </InputGroupAddon>
                <InputGroupInput
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ძებნა…"
                  className="h-full"
                />
              </InputGroup>
              <Tabs
                value={channel}
                onValueChange={(v) => {
                  if (v) {
                    setChannel(v as AdminContactFilter);
                    setSelectedId(null);
                  }
                }}
              >
                <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-surface-lowest/70 p-1">
                  {channelTabs.map((tab) => (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="h-8 rounded-lg text-xs data-active:bg-primary/15 data-active:text-primary"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            <ScrollArea className="min-h-[280px] flex-1 lg:max-h-[min(72vh,640px)]">
              {isLoading ? (
                <ListSkeleton />
              ) : filtered.length === 0 ? (
                <Empty className="border-0 py-16">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Inbox className="size-5" />
                    </EmptyMedia>
                    <EmptyTitle>ცარიელია</EmptyTitle>
                    <EmptyDescription>
                      ამ ფილტრით შეტყობინება ჯერ არ მოვიდა.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ul className="divide-y divide-white/6">
                  {filtered.map((item) => (
                    <InboxRow
                      key={item.id}
                      item={item}
                      active={selected?.id === item.id}
                      onSelect={() => setSelectedId(item.id)}
                    />
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>

          <div className="min-h-[320px] flex-1 bg-surface-lowest/30 p-4 md:p-6">
            {isLoading ? (
              <Skeleton className="h-full min-h-[280px] rounded-2xl" />
            ) : selected ? (
              <ContactDetail item={selected} />
            ) : (
              <Empty className="h-full min-h-[280px] border-0">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MessageSquareText className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle>აირჩიე შეტყობინება</EmptyTitle>
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </div>
      </ContentPanel>
    </PageFrame>
  );
}

function InboxRow({
  item,
  active,
  onSelect,
}: {
  item: AdminContactItem;
  active: boolean;
  onSelect: () => void;
}) {
  const isSupport = item.channel === "instructor_support";
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "w-full px-4 py-3.5 text-left transition-colors",
          active ? "bg-primary/12" : "hover:bg-white/4",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-semibold text-sm text-foreground">
            {item.fullName}
          </p>
          <time className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
            {formatWhen(item.createdAt)}
          </time>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {item.email}
        </p>
        <p className="mt-2 line-clamp-1 text-sm font-medium text-foreground/90">
          {item.subject}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {previewBody(item.message)}
        </p>
        <div className="mt-2">
          <Badge
            variant="outline"
            className={cn(
              "rounded-md px-1.5 py-0 text-[10px] font-semibold",
              isSupport
                ? "border-sky-500/35 bg-sky-500/10 text-sky-800 dark:text-sky-200"
                : "border-white/15 bg-white/5 text-muted-foreground",
            )}
          >
            {isSupport ? "Support" : "კონტაქტი"}
          </Badge>
        </div>
      </button>
    </li>
  );
}

function ContactDetail({ item }: { item: AdminContactItem }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-card shadow-sm">
      <header className="border-b border-white/8 px-5 py-4 md:px-6">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {item.channel === "instructor_support"
            ? "ინსტრუქტორის მხარდაჭერა"
            : "საჯარო კონტაქტი"}
        </p>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
          {item.subject}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-4 text-primary" aria-hidden />
            {item.fullName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="size-4 text-primary" aria-hidden />
            <a
              href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
              className="font-medium text-primary hover:underline"
            >
              {item.email}
            </a>
          </span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          მიღებულია: {formatWhen(item.createdAt)}
        </p>
      </header>
      <ScrollArea className="min-h-0 flex-1 px-5 py-4 md:px-6">
        <pre className="font-sans text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
          {item.message}
        </pre>
      </ScrollArea>
      <footer className="border-t border-white/8 px-5 py-4 md:px-6">
        <Button
          type="button"
          className="rounded-xl"
          render={
            <a
              href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
            />
          }
          nativeButton={false}
        >
          <Mail className="mr-2 size-4" aria-hidden />
          პასუხი ელფოსტით
        </Button>
      </footer>
    </article>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}