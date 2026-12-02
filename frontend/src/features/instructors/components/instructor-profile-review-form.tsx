"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Pencil, Star, Trash2 } from "lucide-react";
import { Loading } from "@/components/shared/loading";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import {
  InputGroup,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import type { InstructorReviewItem } from "@/features/instructors/api/instructor-reviews";
import {
  useCreateInstructorReview,
  useDeleteInstructorReview,
  useUpdateInstructorReview,
} from "@/features/instructors/hooks/instructor-reviews";
import {
  instructorReviewSchema,
  type InstructorReviewSchema,
} from "@/features/instructors/schema/instructor-review.schema";
import { cn } from "@/lib/utils";

const reviewCardClass = cn(
  "rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm",
  "dark:border-white/15 dark:bg-surface-container",
);

const reviewTextareaGroupClass = cn(
  "h-auto min-h-28 items-start rounded-xl border border-slate-200/90 bg-white py-2 shadow-[inset_0_1px_2px_rgb(0_0_0_/_4%)]",
  "ring-1 ring-slate-900/[0.04] focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15",
  "dark:border-white/15 dark:bg-surface-container-low dark:ring-white/5",
);

function ReadonlyStars({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 dark:border-white/12 dark:bg-surface-low">
      {Array.from({ length: 5 }).map((_, index) => {
        const star = index + 1;
        const active = star <= value;
        return (
          <Star
            key={star}
            className={cn(
              "size-7",
              active
                ? "fill-amber-400 text-amber-400"
                : "fill-none text-amber-400/25",
            )}
            aria-hidden
          />
        );
      })}
      <span className="sr-only">{value} ვარსკვლავი</span>
    </div>
  );
}

function InteractiveStars({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-1 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 dark:border-white/12 dark:bg-surface-low">
      {Array.from({ length: 5 }).map((_, index) => {
        const star = index + 1;
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`${star} ვარსკვლავი`}
            className={cn(
              "rounded-md p-0.5 transition-colors",
              disabled ? "cursor-not-allowed opacity-60" : "hover:scale-105",
            )}
            onClick={() => onChange(star)}
          >
            <Star
              className={cn(
                "size-8",
                active
                  ? "fill-amber-400 text-amber-400"
                  : "text-on-surface-variant/40",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

export function InstructorProfileReviewForm({
  instructorId,
  existingReview,
  isLoggedIn,
  isStudent,
}: {
  instructorId: string;
  existingReview: InstructorReviewItem | null | undefined;
  isLoggedIn: boolean;
  isStudent: boolean;
}) {
  const createReview = useCreateInstructorReview(instructorId);
  const updateReview = useUpdateInstructorReview(instructorId);
  const deleteReview = useDeleteInstructorReview(instructorId);
  const [isEditing, setIsEditing] = useState(false);

  const form = useForm<InstructorReviewSchema>({
    resolver: zodResolver(instructorReviewSchema),
    defaultValues: {
      rating: existingReview?.rating ?? 0,
      comment: existingReview?.comment ?? "",
    },
  });
  const rating = useWatch({ control: form.control, name: "rating" });

  useEffect(() => {
    form.reset({
      rating: existingReview?.rating ?? 0,
      comment: existingReview?.comment ?? "",
    });
  }, [existingReview, form]);

  if (!isLoggedIn) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300/90 bg-white/90 p-5 text-sm text-on-surface-variant dark:border-white/15 dark:bg-surface-container/80">
        შეფასების დასაწერად{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          შედი ანგარიშში
        </Link>
        .
      </div>
    );
  }

  if (!isStudent) {
    return null;
  }

  const isPending =
    createReview.isPending || updateReview.isPending || deleteReview.isPending;

  const onSubmit = async (values: InstructorReviewSchema) => {
    const comment = values.comment?.trim() || undefined;
    if (existingReview) {
      await updateReview.mutateAsync({
        id: existingReview.id,
        rating: values.rating,
        comment: comment ?? null,
      });
      setIsEditing(false);
    } else {
      await createReview.mutateAsync({
        rating: values.rating,
        comment,
      });
    }
  };

  const showReadOnly = Boolean(existingReview) && !isEditing;

  if (showReadOnly && existingReview) {
    return (
      <div className={reviewCardClass}>
        <h3 className="mb-1 text-base font-bold text-on-surface">
          შენი შეფასება
        </h3>
        <p className="mb-4 text-xs text-on-surface-variant">
          შეფასება გამოქვეყნებულია. ცვლილებისთვის დააჭირე „რედაქტირებას“.
        </p>

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              შეფასება
            </p>
            <ReadonlyStars value={existingReview.rating} />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              კომენტარი
            </p>
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/50 px-3.5 py-3 text-sm leading-relaxed text-on-surface dark:border-white/12 dark:bg-surface-low">
              {existingReview.comment?.trim() ? (
                existingReview.comment
              ) : (
                <span className="italic text-muted-foreground">
                  კომენტარი არ არის დატოვებული.
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              className="h-10 rounded-xl"
              onClick={() => setIsEditing(true)}
            >
              <Pencil className="size-4" />
              რედაქტირება
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              className="h-10 rounded-xl border-slate-200/90 bg-white dark:border-white/15"
              onClick={() => deleteReview.mutate(existingReview.id)}
            >
              <Trash2 className="size-4" />
              წაშლა
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={reviewCardClass}>
      <h3 className="mb-1 text-base font-bold text-on-surface">
        {existingReview ? "შეფასების რედაქტირება" : "დაწერე შეფასება"}
      </h3>
      <p className="mb-4 text-xs text-on-surface-variant">
        {existingReview
          ? "შეცვალე ვარსკვლავები ან კომენტარი და დააჭირე „შენახვას“."
          : "შეფასება ხილული იქნება ინსტრუქტორის პროფილზე."}
      </p>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Field data-invalid={!!form.formState.errors.rating}>
            <FieldLabel className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              შეფასება
            </FieldLabel>
            <FieldContent>
              <InteractiveStars
                value={rating}
                disabled={isPending}
                onChange={(next) =>
                  form.setValue("rating", next, { shouldValidate: true })
                }
              />
              <FieldError errors={[form.formState.errors.rating]} />
            </FieldContent>
          </Field>

          <Field data-invalid={!!form.formState.errors.comment}>
            <FieldLabel
              htmlFor="instructor-review-comment"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              კომენტარი (არასავალდებულო)
            </FieldLabel>
            <FieldContent>
              <InputGroup className={reviewTextareaGroupClass}>
                <InputGroupTextarea
                  id="instructor-review-comment"
                  rows={4}
                  placeholder="მაგ: მოთმინებით და გასაგებად ხსნიდა..."
                  className="min-h-24 resize-none bg-transparent px-3"
                  {...form.register("comment")}
                />
              </InputGroup>
              <FieldError errors={[form.formState.errors.comment]} />
            </FieldContent>
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={isPending || rating < 1}
              className="h-10 rounded-xl"
            >
              {isPending ? (
                <>
                  <Loading size={16} aria-hidden />
                  ინახება...
                </>
              ) : existingReview ? (
                "შენახვა"
              ) : (
                "გამოქვეყნება"
              )}
            </Button>
            {existingReview ? (
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                className="h-10 rounded-xl border-slate-200/90 bg-white dark:border-white/15"
                onClick={() => {
                  form.reset({
                    rating: existingReview.rating,
                    comment: existingReview.comment ?? "",
                  });
                  setIsEditing(false);
                }}
              >
                გაუქმება
              </Button>
            ) : null}
          </div>
        </form>
      </Form>
    </div>
  );
}
