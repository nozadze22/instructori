"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import type { SystemMessageBroadcastItem } from "@/features/admin/api/system-messages";
import {
  useDeleteSystemMessageBroadcast,
  useSystemMessageBroadcasts,
  useUpdateSystemMessageBroadcast,
} from "@/features/admin/hooks/system-messages";
import {
  updateSystemMessageContentSchema,
  type SystemMessageAudience,
  type UpdateSystemMessageContentSchema,
} from "@/features/admin/schema/system-message.schema";
import { ProfileEditModal } from "@/components/shared/profile-edit-modal";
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
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ContentPanel } from "@/features/instructor/components/page-frame";
import { LoadingFallback } from "@/components/shared/loading";
import { cn } from "@/lib/utils";

const audienceLabels: Record<SystemMessageAudience, string> = {
  INSTRUCTORS: "ინსტრუქტორები",
  USERS: "სტუდენტები",
  ALL: "ყველა",
};

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString("ka-GE", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

type AdminSystemMessageHistoryProps = {
  embedded?: boolean;
};

export function AdminSystemMessageHistory({
  embedded = false,
}: AdminSystemMessageHistoryProps) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useSystemMessageBroadcasts();
  const update = useUpdateSystemMessageBroadcast();
  const remove = useDeleteSystemMessageBroadcast();
  const [editing, setEditing] = useState<SystemMessageBroadcastItem | null>(
    null,
  );
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const form = useForm<UpdateSystemMessageContentSchema>({
    resolver: zodResolver(updateSystemMessageContentSchema),
    defaultValues: { title: "", body: "" },
  });

  const openEdit = (item: SystemMessageBroadcastItem) => {
    setEditing(item);
    form.reset({ title: item.title, body: item.body });
  };

  const items = data?.items ?? [];

  return (
    <>
      <ContentPanel
        className={cn(
          "mx-auto max-w-2xl space-y-4 p-5 sm:p-6",
          embedded ? "mt-0" : "mt-8",
        )}
      >
        {!embedded ? (
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              გაგზავნილი შეტყობინებები
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              სათაურისა და ტექსტის შეცვლა ყველა მიმღებთან გამოჩნდება (ზარი +
              ჩატის „სისტემა“).
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            რედაქტირება ან წაშლა ყველა მიმღებთან (ზარი + ჩატის „სისტემა“) მოქმედებს.
          </p>
        )}

        {isLoading ? (
          <LoadingFallback message="იტვირთება..." />
        ) : isError ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 px-4 py-6 text-center">
            <p className="text-sm font-medium text-destructive">
              სია ვერ ჩაიტვირთა.
            </p>
            <p className="text-xs text-muted-foreground">
              {error instanceof Error ? error.message : "უცნობი შეცდომა"}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              {isFetching ? "იტვირთება..." : "ხელახლა"}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border/70 px-4 py-10 text-center text-sm text-muted-foreground">
            ჯერ გაგზავნილი სისტემური შეტყობინება არ არის.
          </p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/60">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold leading-snug">{item.title}</p>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {item.body}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {audienceLabels[item.audience]} ·{" "}
                    {item.recipientCount.toLocaleString("ka-GE")} მიმღები ·{" "}
                    {item.adminFullName} · {formatWhen(item.createdAt)}
                    {item.updatedAt !== item.createdAt
                      ? " · განახლებული"
                      : null}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil className="size-3.5" />
                    რედაქტირება
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(item.id)}
                  >
                    <Trash2 className="size-3.5" />
                    წაშლა
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </ContentPanel>

      <ProfileEditModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title="სისტემური შეტყობინების რედაქტირება"
        description="ცვლილება ყველა მიმღების შეტყობინებასა და ჩატის სისტემურ ნაკადში გამოჩნდება."
        formId="admin-system-message-edit"
        submitLabel="შენახვა"
        isSubmitting={update.isPending}
      >
        <Form {...form}>
          <form
            id="admin-system-message-edit"
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => {
              if (!editing) return;
              update.mutate(
                { id: editing.id, data: values },
                { onSuccess: () => setEditing(null) },
              );
            })}
          >
            <FieldGroup className="space-y-4">
              <Field data-invalid={!!form.formState.errors.title}>
                <FieldLabel htmlFor="edit-system-title">სათაური</FieldLabel>
                <FieldContent>
                  <Input
                    id="edit-system-title"
                    maxLength={200}
                    {...form.register("title")}
                  />
                  <FieldError errors={[form.formState.errors.title]} />
                </FieldContent>
              </Field>
              <Field data-invalid={!!form.formState.errors.body}>
                <FieldLabel htmlFor="edit-system-body">ტექსტი</FieldLabel>
                <FieldContent>
                  <Textarea
                    id="edit-system-body"
                    rows={6}
                    maxLength={4000}
                    className="resize-y"
                    {...form.register("body")}
                  />
                  <FieldError errors={[form.formState.errors.body]} />
                </FieldContent>
              </Field>
            </FieldGroup>
          </form>
        </Form>
      </ProfileEditModal>

      <AlertDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>სისტემური შეტყობინების წაშლა?</AlertDialogTitle>
            <AlertDialogDescription>
              შეტყობინება მიახლოებით ყველა მიმღებთან გაქრება — ზარიდან და ჩატის
              „სისტემა“-დან.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              გაუქმება
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending || !deleteId}
              onClick={(event) => {
                event.preventDefault();
                if (!deleteId) return;
                remove.mutate(deleteId, {
                  onSuccess: () => setDeleteId(null),
                });
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "იშლება..." : "წაშლა"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}