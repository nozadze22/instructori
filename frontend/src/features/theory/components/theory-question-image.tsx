"use client";

import { ImageOff, Loader2, ZoomIn } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
  type SyntheticEvent,
} from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { normalizeTheoryImageUrl } from "@/features/theory/lib/normalize-theory-image-url";
import { cn } from "@/lib/utils";

/** ფაილის ქვედა შავი ზოლი (არა მთელი სცენა — მანქანას არ ვიჭრით). */
const BOTTOM_CAPTION_TRIM = 0.085;

function visibleFrameHeightPx(
  img: HTMLImageElement,
  containerWidth: number,
): number | null {
  const width = containerWidth || img.clientWidth;
  if (!width || !img.naturalWidth) return null;
  const scaledHeight = (img.naturalHeight / img.naturalWidth) * width;
  return scaledHeight * (1 - BOTTOM_CAPTION_TRIM);
}

type TheoryQuestionImageProps = {
  src: string;
  sourceId?: string | null;
  alt?: string;
  priority?: boolean;
  className?: string;
  variant?: "inline" | "hero";
  expandable?: boolean;
};

type TheoryImageViewportProps = {
  src: string;
  alt: string;
  priority?: boolean;
  loaded: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onLoad: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError: () => void;
  frameHeight: number | null;
  maxHeightStyle?: string;
  showLoader?: boolean;
};

function TheoryImageViewport({
  src,
  alt,
  priority = false,
  loaded,
  containerRef,
  onLoad,
  onError,
  frameHeight,
  maxHeightStyle,
  showLoader = true,
}: TheoryImageViewportProps) {
  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full overflow-hidden rounded-xl bg-muted/15 leading-none",
        !loaded && showLoader && "min-h-[10rem] sm:min-h-[12rem]",
      )}
      style={{
        height: frameHeight != null ? frameHeight : undefined,
        maxHeight: maxHeightStyle,
      }}
    >
      {!loaded && showLoader ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2"
          aria-hidden
        >
          <Skeleton className="absolute inset-0 rounded-xl bg-muted/50" />
          <Loader2 className="relative z-[1] size-8 animate-spin text-muted-foreground/50" />
          <span className="relative z-[1] text-[11px] font-medium text-muted-foreground">
            სურათი იტვირთება…
          </span>
        </div>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        onLoad={onLoad}
        onError={onError}
        className={cn(
          "block h-auto w-full max-w-full transition-opacity duration-500 ease-out",
          loaded ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

function useTheoryImageFrame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [frameHeight, setFrameHeight] = useState<number | null>(null);

  const measure = useCallback((img: HTMLImageElement) => {
    const width = containerRef.current?.clientWidth ?? img.clientWidth;
    const height = visibleFrameHeightPx(img, width);
    if (height != null && height > 0) {
      setFrameHeight(height);
      setLoaded(true);
    }
  }, []);

  const handleLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      measure(event.currentTarget);
    },
    [measure],
  );

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      const img = node.querySelector("img");
      if (img?.complete && img.naturalWidth > 0) {
        measure(img);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [measure]);

  return { containerRef, loaded, frameHeight, handleLoad };
}

type FramedImageProps = Omit<
  TheoryImageViewportProps,
  "loaded" | "frameHeight" | "containerRef" | "onLoad"
>;

function TheoryFramedImage(props: FramedImageProps) {
  const { containerRef, loaded, frameHeight, handleLoad } = useTheoryImageFrame();
  return (
    <TheoryImageViewport
      {...props}
      loaded={loaded}
      frameHeight={frameHeight}
      containerRef={containerRef}
      onLoad={handleLoad}
    />
  );
}

function TheoryImageZoom({
  src,
  alt,
  open,
  onOpenChange,
}: {
  src: string;
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        overlayClassName="bg-black/75 supports-backdrop-filter:backdrop-blur-sm"
        className={cn(
          "gap-0 overflow-visible border-0 bg-transparent p-0 shadow-none ring-0",
          "w-[min(96vw,1400px)] max-w-[min(96vw,1400px)]",
          "sm:max-w-[min(96vw,1400px)]",
          "!max-w-[min(96vw,1400px)]",
        )}
      >
        <DialogTitle className="sr-only">კითხვის სურათი</DialogTitle>
        <div className="w-full rounded-2xl bg-card p-2 shadow-2xl ring-1 ring-white/15 sm:p-3">
          <TheoryFramedImage
            key={src}
            src={src}
            alt={alt}
            priority
            onError={() => {}}
            maxHeightStyle="92vh"
            showLoader={false}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TheoryQuestionImageFrame({
  src,
  sourceId,
  alt = "",
  priority = false,
  className,
  variant = "inline",
  expandable,
}: TheoryQuestionImageProps) {
  const resolvedSrc = normalizeTheoryImageUrl(src, sourceId) ?? src;
  const [failed, setFailed] = useState(false);
  const [retrySrc, setRetrySrc] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const displaySrc = retrySrc ?? resolvedSrc;

  const canExpand = (expandable ?? variant === "hero") && !failed;
  const isHero = variant === "hero";

  const maxHeightStyle = isHero ? "min(44rem, 80vh)" : "18rem";

  const shellClass = cn(
    "group relative w-full overflow-hidden rounded-2xl border border-border/50 bg-background",
    isHero && "p-1 sm:p-1.5",
    canExpand &&
      "cursor-zoom-in transition-[box-shadow,ring-color] hover:shadow-md hover:ring-2 hover:ring-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
    className,
  );

  const imageBlock = failed ? (
    <div className="flex min-h-[10rem] flex-col items-center justify-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
      <ImageOff className="size-8 text-muted-foreground/60" aria-hidden />
      <span>სურათი ვერ ჩაიტვირთა</span>
    </div>
  ) : (
    <TheoryFramedImage
      key={displaySrc}
      src={displaySrc}
      alt={alt}
      priority={priority}
      onError={() => {
        if (displaySrc !== src) {
          setRetrySrc(src);
          return;
        }
        setFailed(true);
      }}
      maxHeightStyle={maxHeightStyle}
    />
  );

  const frameInner = (
    <>
      {imageBlock}
      {canExpand && !failed ? (
        <ZoomIn
          className="pointer-events-none absolute top-2 right-2 z-[2] size-4 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/65 group-focus-visible:text-muted-foreground/75 sm:top-2.5 sm:right-2.5 sm:size-5"
          aria-hidden
        />
      ) : null}
    </>
  );

  return (
    <>
      {canExpand ? (
        <button
          type="button"
          className={shellClass}
          onClick={() => setZoomOpen(true)}
          aria-label="სურათის გაფართოება"
        >
          {frameInner}
        </button>
      ) : (
        <div className={shellClass}>{frameInner}</div>
      )}

      {canExpand ? (
        <TheoryImageZoom
          src={displaySrc}
          alt={alt}
          open={zoomOpen}
          onOpenChange={setZoomOpen}
        />
      ) : null}
    </>
  );
}

export function TheoryQuestionImage(props: TheoryQuestionImageProps) {
  return (
    <TheoryQuestionImageFrame
      key={`${props.src}|${props.sourceId ?? ""}`}
      {...props}
    />
  );
}