"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const MOBILE_HERO_IMAGE = "/mobile_image.avif";
const ROTATE_MS = 5 * 60 * 1000;

type MobileSlide = {
  title: string;
  lead: string;
};

function slideIndexAt(now: number, length: number) {
  if (length <= 0) return 0;
  return Math.floor(now / ROTATE_MS) % length;
}

function useMobileSlideRotation(length: number) {
  const [index, setIndex] = useState(() => slideIndexAt(Date.now(), length));

  useEffect(() => {
    if (length <= 1) return;

    const sync = () => setIndex(slideIndexAt(Date.now(), length));
    sync();
    const id = window.setInterval(sync, 30_000);
    return () => window.clearInterval(id);
  }, [length]);

  return index;
}

function MobileShowcase() {
  return (
    <div className="relative mx-auto w-full max-w-[min(100%,36rem)] lg:max-w-none lg:justify-self-start">
      <div
        aria-hidden
        className="absolute inset-x-[5%] bottom-[-4%] h-24 rounded-[50%] bg-black/10 blur-3xl md:h-28"
      />
      <Image
        src={MOBILE_HERO_IMAGE}
        alt="მობილური შეტყობინებების მაგალითი"
        width={900}
        height={1800}
        priority
        sizes="(max-width: 1024px) 92vw, 480px"
        className="relative z-0 mx-auto h-auto w-full max-w-[min(100%,28rem)] drop-shadow-[0_40px_80px_rgb(0_0_0/0.2)] sm:max-w-[30rem] md:max-w-[34rem] lg:max-w-[28rem] xl:max-w-[32rem]"
      />
    </div>
  );
}

export function MobileSection() {
  const t = useTranslations("home.mobileSection");
  const slides = useMemo(() => t.raw("slides") as MobileSlide[], [t]);
  const slideIndex = useMobileSlideRotation(slides.length);
  const slide = slides[slideIndex] ?? slides[0];

  if (!slide) return null;

  return (
    <section
      id="mobile-alerts"
      className="relative overflow-hidden bg-[#f8f9fb] px-4 py-16 md:py-24 dark:bg-surface-low"
    >
      <div className="pointer-events-none absolute -left-20 top-1/4 size-72 rounded-full bg-rose-200/30 blur-[90px] dark:bg-rose-500/10" />
      <div className="pointer-events-none absolute -right-16 bottom-0 size-80 rounded-full bg-primary/10 blur-[100px]" />

      <div className="relative z-10 mx-auto grid max-w-container grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 xl:gap-16">
        <MobileShowcase />

        <div
          key={slideIndex}
          className="mx-auto max-w-lg animate-in fade-in space-y-6 duration-500 text-center lg:mx-0 lg:max-w-md lg:text-left"
        >
          <Badge
            variant="outline"
            className="h-auto gap-1.5 rounded-full border-rose-300/80 bg-rose-50 px-3.5 py-1 text-xs font-semibold tracking-wide text-rose-700 uppercase dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <Clock className="size-3.5" aria-hidden />
            {t("soonBadge")}
          </Badge>

          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-zinc-900 md:text-4xl md:leading-[1.15] dark:text-foreground">
            {slide.title}
          </h2>

          <p className="text-base leading-relaxed text-zinc-600 dark:text-muted-foreground">
            {slide.lead}
          </p>

          <p className="rounded-xl border border-border/60 bg-white/70 px-4 py-3 text-sm leading-relaxed text-muted-foreground dark:bg-surface-lowest/80">
            {t("soonNote")}
          </p>

          <Button
            type="button"
            size="lg"
            disabled
            className="h-12 cursor-not-allowed rounded-xl border border-border/70 bg-muted/50 px-8 text-sm font-semibold text-muted-foreground opacity-90 shadow-none"
          >
            {t("ctaSoon")}
          </Button>
        </div>
      </div>
    </section>
  );
}