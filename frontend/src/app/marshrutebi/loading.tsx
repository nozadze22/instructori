import { RouteCatalogSkeleton } from "@/features/routes/components/route-catalog-skeleton";

export default function MarshrutebiLoading() {
  return (
    <div className="bg-surface-lowest px-4 pb-16 pt-8 md:px-6">
      <div className="mx-auto max-w-container space-y-8">
        <ButtonBlockPlaceholder />
        <RouteCatalogSkeleton count={6} />
      </div>
    </div>
  );
}

function ButtonBlockPlaceholder() {
  return (
    <div className="mx-auto h-24 w-full max-w-3xl animate-pulse rounded-2xl bg-white/5" />
  );
}