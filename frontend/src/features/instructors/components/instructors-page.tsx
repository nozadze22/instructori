"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Lock,
  MapPin,
  Search,
  Star,
  Users,
} from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import { InstructorDirectoryCard } from "@/features/instructors/components/instructor-directory-card";
import { InstructorModal } from "@/features/instructors/components/modale/instructor-modal";
import { useInstructorCatalog } from "@/features/instructors/hooks/instructors";
import { searchParams } from "@/lib/search-params";

const LOGIN_NEXT = `/login?next=${encodeURIComponent("/instructors")}`;

export function InstructorsPage() {
  const router = useRouter();
  const [sort, setSort] = useQueryState(
    "instructorSort",
    searchParams.instructorSort.withOptions({
      history: "replace",
      shallow: true,
    }),
  );
  const {
    instructors,
    totalCount,
    previewLimit,
    fullAccess,
    isMeLoading,
    isLoading,
    isError,
    error,
  } = useInstructorCatalog(sort);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInstructor, setModalInstructor] =
    useState<InstructorDirectoryItem | null>(null);

  const openInstructorModal = (instructor: InstructorDirectoryItem) => {
    if (isMeLoading) return;
    if (!fullAccess) {
      router.push(LOGIN_NEXT);
      return;
    }
    setModalInstructor(instructor);
    setModalOpen(true);
  };

  const cities = useMemo(
    () =>
      [...new Set(instructors.map((instructor) => instructor.city).filter(Boolean))]
        .sort((left, right) => left!.localeCompare(right!, "ka")),
    [instructors],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return instructors.filter((instructor) => {
      if (city !== "all" && instructor.city !== city) return false;
      if (!query) return true;

      return [instructor.fullName, instructor.city, instructor.bio]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [city, instructors, search]);

  const hiddenCount =
    !fullAccess && totalCount > (previewLimit ?? filtered.length)
      ? totalCount - (previewLimit ?? 0)
      : 0;

  const showLoginCta = !fullAccess && !isMeLoading && hiddenCount > 0;

  return (
    <div className="flex w-full flex-col gap-8 py-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Users className="size-3.5" />
            აქტიური ინსტრუქტორები
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
            აირჩიე ინსტრუქტორი
          </h1>
          <p className="text-base leading-7 text-muted-foreground">
            გახსენი პროფილი და გაუგზავნე შეტყობინება. ინსტრუქტორი მას თავის
            დაშბორდში დაინახავს.
          </p>
          {!fullAccess && !isMeLoading ? (
            <p className="text-sm text-muted-foreground">
              სტუმარს ჩანს პირველი{" "}
              <strong className="text-foreground">{previewLimit ?? 10}</strong>{" "}
              ინსტრუქტორი. სრული კატალოგისთვის{" "}
              <Link href={LOGIN_NEXT} className="font-semibold text-primary hover:underline">
                შედი ანგარიშში
              </Link>
              .
            </p>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          ნაპოვნია{" "}
          <strong className="text-foreground">
            {fullAccess ? filtered.length : `${filtered.length} / ${totalCount}`}
          </strong>{" "}
          ინსტრუქტორი
        </p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-white/8 bg-surface-low p-4 lg:grid-cols-12">
        {fullAccess ? (
          <>
            <div className="relative lg:col-span-5">
              <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="მოძებნე სახელით, ქალაქით ან ბიოთი"
                className="h-12 w-full rounded-xl border border-white/10 bg-surface-container pr-4 pl-12 text-sm outline-none focus:border-primary/50"
              />
            </div>
            <div className="relative lg:col-span-3">
              <MapPin className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
              <select
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-surface-container pr-10 pl-12 text-sm outline-none focus:border-primary/50"
              >
                <option value="all">ყველა ქალაქი</option>
                {cities.map((item) => (
                  <option key={item} value={item ?? ""}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </>
        ) : null}
        <div className={`relative ${fullAccess ? "lg:col-span-4" : "lg:col-span-12"}`}>
          <Star className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-amber-400" />
          <select
            value={sort}
            onChange={(event) =>
              void setSort(
                event.target.value as "rating" | "newest" | "oldest",
              )
            }
            className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-white/10 bg-surface-container pr-10 pl-12 text-sm outline-none focus:border-primary/50"
            aria-label="დალაგება"
          >
            <option value="rating">რეიტინგით</option>
            <option value="newest">უახლესი</option>
            <option value="oldest">უძველესი</option>
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {isLoading || isMeLoading ? (
        <LoadingFallback message="ინსტრუქტორები იტვირთება..." />
      ) : null}

      {isError ? (
        <p className="py-16 text-center text-sm text-destructive">
          {error instanceof Error
            ? error.message
            : "ინსტრუქტორების ჩატვირთვა ვერ მოხერხდა"}
        </p>
      ) : null}

      {!isLoading && !isMeLoading && !isError && filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          ინსტრუქტორი ვერ მოიძებნა.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((instructor) => (
          <InstructorDirectoryCard
            key={instructor.id}
            instructor={instructor}
            showMemberDetails={fullAccess}
            onOpenProfile={openInstructorModal}
          />
        ))}
      </div>

      <InstructorModal
        instructorId={modalInstructor?.id ?? null}
        preview={modalInstructor}
        open={modalOpen}
        onOpenChange={(next) => {
          setModalOpen(next);
          if (!next) {
            setModalInstructor(null);
          }
        }}
      />

      {showLoginCta ? (
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/[0.08] to-transparent px-6 py-10 text-center shadow-[0_20px_60px_rgb(173_198_255_/_12%)]">
          <p className="text-sm text-muted-foreground md:text-base">
            კატალოგში კიდევ{" "}
            <strong className="text-foreground">{hiddenCount}</strong> აქტიური
            ინსტრუქტორია. სრული სიისა და კონტაქტისთვის შესვლა საჭიროა.
          </p>
          <Button
            size="lg"
            render={<Link href={LOGIN_NEXT} />}
            className="h-14 min-w-[min(100%,20rem)] rounded-2xl px-10 text-base font-bold shadow-xl shadow-primary/30"
          >
            <Lock className="size-5" />
            მეტის ნახვა — შესვლა
            <ArrowRight className="size-5" />
          </Button>
          <p className="text-xs text-muted-foreground">
            ანგარიში არ გაქვს?{" "}
            <Link
              href={`/register?next=${encodeURIComponent("/instructors")}`}
              className="font-semibold text-primary hover:underline"
            >
              რეგისტრაცია
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}