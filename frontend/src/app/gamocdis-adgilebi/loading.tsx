import { LoadingFallback } from "@/components/shared/loading";

export default function ExamSlotsLoading() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoadingFallback message="ადგილები იტვირთება..." size={48} />
    </div>
  );
}
