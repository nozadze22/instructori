import { Loading, type LoadingProps } from "@/components/shared/loading";
import { cn } from "@/lib/utils";

function Spinner({ className, size = 16, ...props }: LoadingProps) {
  return (
    <Loading
      data-slot="spinner"
      size={size}
      className={cn(className)}
      {...props}
    />
  );
}

export { Spinner };