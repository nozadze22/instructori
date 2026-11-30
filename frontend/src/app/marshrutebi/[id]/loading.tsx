import { RouteDetailSkeleton } from "@/features/routes/components/route-detail-skeleton";

export default function PublicRouteDetailLoading() {
  return (
    <div className="bg-surface-lowest px-4 pb-16 pt-8 md:px-6">
      <div className="mx-auto max-w-container">
        <RouteDetailSkeleton embedded />
      </div>
    </div>
  );
}