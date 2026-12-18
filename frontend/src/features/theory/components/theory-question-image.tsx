"use client";

import Image from "next/image";
import { ImageOff, Loader2 } from "lucide-react";
import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type TheoryQuestionImageProps = {
  src: string;
  alt?: string;
  /** მიმდინარე კითხვა — უფრო სწრაფი ჩატვირთვა */
  priority?: boolean;
  className?: string;
  variant?: "inline" | "hero";
};

function canUseNextImage(src: string): boolean {
  try {
    const { hostname, protocol } = new URL(src);
    if (protocol !== "https:") return false;
    return (
      hostname === "raw.githubusercontent.com" ||
      hostname === "lh3.googleusercontent.com" ||
      hostname.endsWith(".amazonaws.com")
    );
  } catch {
    return false;
  }
}

function TheoryQuestionImageFrame({
  src,
  alt = "",
  priority = false,
  className,
  variant = "inline",
}: TheoryQuestionImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const useNext = canUseNextImage(src);

  const shellClass = cn(
    "relative w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950",
    variant === "hero" ? "min-h-[12.5rem] max-h-80" : "min-h-[10rem] max-h-72",
    className,
  );

  return (
    <div className={shellClass}>
      {!loaded && !failed ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2">
          <Skeleton className="absolute inset-0 rounded-none bg-zinc-800/80" />
          <div
            className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/5 to-transparent"
            aria-hidden
          />
          <Loader2 className="relative z-[1] size-8 animate-spin text-white/35" />
          <span className="relative z-[1] text-[11px] font-medium text-white/40">
            სურათი იტვირთება…
          </span>
        </div>
      ) : null}

      {failed ? (
        <div className="flex min-h-[10rem] flex-col items-center justify-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
          <ImageOff className="size-8 text-muted-foreground/60" aria-hidden />
          <span>სურათი ვერ ჩაიტვირთა</span>
        </div>
      ) : useNext ? (
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 720px"
          className={cn(
            "object-contain transition-opacity duration-500 ease-out",
            loaded ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className={cn(
            "absolute inset-0 m-auto max-h-full max-w-full object-contain transition-opacity duration-500 ease-out",
            loaded ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export function TheoryQuestionImage(props: TheoryQuestionImageProps) {
  return <TheoryQuestionImageFrame key={props.src} {...props} />;
}