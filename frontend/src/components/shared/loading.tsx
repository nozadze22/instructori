import { cn } from "@/lib/utils";
import type { CSSProperties, ReactNode } from "react";

export type LoadingProps = Omit<
  React.ComponentProps<"div">,
  "children" | "color"
> & {
  /** Loader height in pixels. Default 48. */
  size?: number;
  color?: string;
  "aria-label"?: string;
};

export function Loading({
  className,
  size,
  color,
  "aria-label": ariaLabel = "Loading",
  style,
  ...rest
}: LoadingProps) {
  const mergedStyle: CSSProperties = {
    ...(size != null ? { "--ldr-size": `${size}px` } : {}),
    ...(color ? { "--ldr-color": color } : {}),
    ...style,
  };

  return (
    <div
      className={cn("ldr-car shrink-0", className)}
      role="status"
      aria-label={ariaLabel}
      style={mergedStyle}
      {...rest}
    >
      <span className="ldr-car-road" />
      <span className="ldr-car-body">
        <span className="ldr-car-wheel" />
        <span className="ldr-car-wheel" />
      </span>
      <span className="ldr-car-wind" />
    </div>
  );
}

export function LoadingCenter({
  className,
  message,
  size = 48,
}: {
  className?: string;
  message?: ReactNode;
  size?: number;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3",
        className,
      )}
    >
      <Loading size={size} />
      {message ? (
        <p className="text-center text-sm text-muted-foreground">{message}</p>
      ) : null}
    </div>
  );
}

export function LoadingRow({
  className,
  message,
  size = 20,
}: {
  className?: string;
  message?: ReactNode;
  size?: number;
}) {
  return (
    <div className={cn("flex items-center justify-center gap-2", className)}>
      <Loading size={size} />
      {message ? (
        <span className="text-sm text-muted-foreground">{message}</span>
      ) : null}
    </div>
  );
}

/** Full-page / layout fallback with localized default copy. */
export function LoadingFallback({
  className,
  message = "იტვირთება...",
  size = 40,
}: {
  className?: string;
  message?: ReactNode;
  size?: number;
}) {
  return (
    <LoadingCenter className={cn("py-16", className)} message={message} size={size} />
  );
}