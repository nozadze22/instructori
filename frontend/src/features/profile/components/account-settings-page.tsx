"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, PauseCircle, ShieldAlert, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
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
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  DELETE_ACCOUNT_CONFIRMATION,
} from "@/features/profile/api/account";
import {
  useDeactivateAccount,
  useDeleteAccount,
} from "@/features/profile/hooks/account";
import { isAdminUser } from "@/lib/auth-paths";
import Wrapper from "@/components/shared/wrapper/wrapper";

const deleteSchema = z.object({
  password: z.string().min(8, "პაროლი მინიმუმ 8 სიმბოლო"),
  confirmation: z
    .string()
    .refine(
      (value) => value === DELETE_ACCOUNT_CONFIRMATION,
      `დაწერე ზუსტად: ${DELETE_ACCOUNT_CONFIRMATION}`,
    ),
});

type DeleteFormInput = z.input<typeof deleteSchema>;
type DeleteFormOutput = z.output<typeof deleteSchema>;

function AccountSettingsContent() {
  const { data: me } = useGetMe();
  const { mutate: deactivate, isPending: isDeactivating } =
    useDeactivateAccount();
  const { mutateAsync: deleteAcc, isPending: isDeleting } = useDeleteAccount();
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const form = useForm<DeleteFormInput, unknown, DeleteFormOutput>({
    resolver: zodResolver(deleteSchema),
    defaultValues: { password: "", confirmation: "" },
  });

  const isAdmin = me ? isAdminUser(me) : false;

  const onDeleteSubmit = async (values: DeleteFormOutput) => {
    await deleteAcc(values);
    setDeleteOpen(false);
    form.reset();
  };

  if (isAdmin) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        ადმინისტრატორის ანგარიში აქედან ვერ მართავს.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Button
        render={<Link href="/profile" />}
        variant="ghost"
        className="rounded-xl text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        პროფილზე დაბრუნება
      </Button>

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          ანგარიშის მართვა
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          დროებითი დევაქტივაცია ან ანგარიშის სრული წაშლა — მოქმედებები მოქმედებს
          მხოლოდ შენს ანგარიშზე.
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-surface-container-low p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <PauseCircle className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-on-surface">
              ანგარიშის დევაქტივაცია
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              პროფილი დამალული იქნება საჯარო კატალოგში. მარშრუტები, სტატისტიკა და
              ისტორია შენარჩუნდება. ხელახალი შესვლისას ანგარიში ავტომატურად
              გააქტიურდება.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4 rounded-xl border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
              disabled={isDeactivating}
              onClick={() => setDeactivateOpen(true)}
            >
              {isDeactivating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PauseCircle className="size-4" />
              )}
              ანგარიშის დევაქტივაცია
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-destructive/25 bg-destructive/5 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
            <Trash2 className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-on-surface">
              ანგარიშის წაშლა
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              ეს მოქმედება საბოლოოა. პერსონალური მონაცემები გაუვიდება, ხოლო
              სასწავლო ჩანაწერები (რომლებიც სხვა მომხმარებლებს ეხება) შენარჩუნდება
              ან დანონიმიზდება.
            </p>
            <Button
              type="button"
              variant="destructive"
              className="mt-4 rounded-xl"
              disabled={isDeleting}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              ანგარიშის წაშლა
            </Button>
          </div>
        </div>
      </section>

      <AlertDialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>დავაქტივებ ანგარიშს?</AlertDialogTitle>
            <AlertDialogDescription className="text-left leading-relaxed">
              გამოხვალ სისტემიდან და პროფილი აღარ ჩანს სტუდენტებისთვის. ყველა
              მონაცემი დარჩება — შეგიძლია ნებისმიერ დროს ხელახალი შესვლით
              გააქტიურო.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">გაუქმება</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-amber-600 hover:bg-amber-600/90"
              disabled={isDeactivating}
              onClick={(event) => {
                event.preventDefault();
                deactivate();
              }}
            >
              {isDeactivating ? "მუშავდება..." : "დევაქტივაცია"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) form.reset();
        }}
      >
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="size-5" />
              ანგარიშის სრული წაშლა
            </AlertDialogTitle>
            <AlertDialogDescription>
              ეს მოქმედება შეუქცევადია. დაადასტურე პაროლით და ფრაზით{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                {DELETE_ACCOUNT_CONFIRMATION}
              </code>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Form {...form}>
            <form
              className="space-y-4 text-left"
              onSubmit={form.handleSubmit(onDeleteSubmit)}
            >
              <FieldGroup>
                    <Field data-invalid={!!form.formState.errors.password}>
                      <FieldLabel htmlFor="delete-password">პაროლი</FieldLabel>
                      <FieldContent>
                        <Input
                          id="delete-password"
                          type="password"
                          autoComplete="current-password"
                          className="h-11 rounded-xl"
                          {...form.register("password")}
                        />
                        <FieldError
                          errors={[form.formState.errors.password]}
                        />
                      </FieldContent>
                    </Field>
                    <Field data-invalid={!!form.formState.errors.confirmation}>
                      <FieldLabel htmlFor="delete-confirmation">
                        დადასტურების ფრაზა
                      </FieldLabel>
                      <FieldContent>
                        <Input
                          id="delete-confirmation"
                          autoComplete="off"
                          className="h-11 rounded-xl font-mono text-sm"
                          placeholder={DELETE_ACCOUNT_CONFIRMATION}
                          {...form.register("confirmation")}
                        />
                        <FieldError
                          errors={[form.formState.errors.confirmation]}
                        />
                      </FieldContent>
                    </Field>
                  </FieldGroup>
                  <AlertDialogFooter className="px-0 pb-0">
                    <AlertDialogCancel type="button" className="rounded-xl">
                      გაუქმება
                    </AlertDialogCancel>
                    <Button
                      type="submit"
                      variant="destructive"
                      className="rounded-xl"
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : null}
                      წაშლა სამუდამოდ
                    </Button>
              </AlertDialogFooter>
            </form>
          </Form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function AccountSettingsPage() {
  return (
    <AuthGate redirectTo="/login" loginRedirect="/login">
      <Wrapper className="flex flex-1 flex-col py-6 lg:py-8">
        <AccountSettingsContent />
      </Wrapper>
    </AuthGate>
  );
}