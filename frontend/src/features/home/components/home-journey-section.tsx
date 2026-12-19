"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  MapPinned,
  Search,
  Sparkles,
} from "lucide-react";

import { useSmoothScrollProgress } from "@/features/home/hooks/use-scroll-through-progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEP_ICONS = [Search, BookOpen, MapPinned, BadgeCheck] as const;
const WALKER_H = 92;
const WALKER_W = 54;

type JourneyStep = {
  title: string;
  description: string;
};

function WalkingAdmin({
  phase,
  walking,
}: {
  phase: number;
  walking: boolean;
}) {
  const swing = walking ? Math.sin(phase * Math.PI * 2) : 0.15;
  const bob = walking ? Math.abs(Math.sin(phase * Math.PI * 2)) * 2 : 0;
  const frontLeg = swing * 28;
  const backLeg = -swing * 28;
  const frontArm = -swing * 18;
  const backArm = swing * 18;

  return (
    <svg
      viewBox="0 0 54 92"
      width={WALKER_W}
      height={WALKER_H}
      className="overflow-visible drop-shadow-[0_1px_0_rgb(255_255_255/0.95)] drop-shadow-[0_10px_12px_rgb(15_23_42/0.35)]"
      aria-hidden
    >
      <ellipse cx="27" cy="88.5" rx="16" ry="2.8" fill="rgb(15 23 42 / 0.22)" />
      <g transform={`translate(0 ${-bob})`}>
        <g transform={`rotate(${backArm} 24 36)`}>
          <path
            d="M24 36c-1 9-0.4 16 1.4 20"
            fill="none"
            stroke="#1e3a8a"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="25.6" cy="57" r="2.4" fill="#e8b892" />
        </g>

        <g transform={`rotate(${backLeg} 26 54)`}>
          <path
            d="M26 54c-1.4 10-1 19.5 0.2 26"
            fill="none"
            stroke="#111827"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d="M24.4 80.4c4.2.4 7.4.2 9.6-.6"
            fill="none"
            stroke="#1e293b"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        <path
          d="M18.5 33.5c1.2 8.8 2.2 15.4 3.4 20.2h12.4c.8-5.2 1.6-12.2 2-20.4-3.2-1.4-6.4-1.8-9.2-1.6-3 .2-5.6.8-8.6 1.8z"
          fill="#2563eb"
        />
        <path d="M22.8 34.2h8.2l.4 9.4h-3.4z" fill="#f8fafc" />
        <circle cx="26.6" cy="39.4" r="1.3" fill="#fbbf24" />

        <g transform={`rotate(${frontLeg} 31 54)`}>
          <path
            d="M31 54c1.6 10 1.2 19.5-.2 26"
            fill="none"
            stroke="#0f172a"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path
            d="M29.2 80.4c4.4.4 7.8.2 10.2-.7"
            fill="none"
            stroke="#1e293b"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        <g transform={`rotate(${frontArm} 32 36)`}>
          <path
            d="M32 36c2.4 8 3.2 15 2.2 20"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="34.4" cy="57" r="2.4" fill="#f3c7a0" />
        </g>

        <circle cx="30" cy="20" r="9.4" fill="#f3c7a0" />
        <path
          d="M21.2 18.6c1.6-7 14.4-8.2 17.6-.2-2.4-1.4-5.2-1.7-8.6-1.7s-6.2.3-9 1.9z"
          fill="#0f172a"
        />
        <circle cx="34.2" cy="20.2" r="1.25" fill="#0f172a" />
        <path
          d="M32.6 24.6c1.5 1.1 3.4 1 4.6-.2"
          fill="none"
          stroke="#c2410c"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function HorizontalZebra({ progress }: { progress: number }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const [travelPx, setTravelPx] = useState(0);
  const lastProgress = useRef(progress);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);

  useLayoutEffect(() => {
    const lane = laneRef.current;
    if (!lane) return;

    const update = () => {
      const max = Math.max(0, lane.clientWidth - WALKER_W - 16);
      setTravelPx(8 + progress * max);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(lane);
    return () => ro.disconnect();
  }, [progress]);

  useLayoutEffect(() => {
    const delta = progress - lastProgress.current;
    const moving = Math.abs(delta) > 0.0015;
    if (moving) setFacing(delta < 0 ? -1 : 1);
    lastProgress.current = progress;
    setWalking(moving);
    if (!moving) return;
    const id = window.setTimeout(() => setWalking(false), 140);
    return () => window.clearTimeout(id);
  }, [progress]);

  return (
    <div className="relative mx-auto w-full max-w-4xl" aria-hidden>
      <div
        ref={laneRef}
        className="relative h-[5.75rem] overflow-visible rounded-[1.35rem] bg-[#3b4456] shadow-[inset_0_0_0_4px_#f1f5f9,0_18px_40px_-16px_rgb(15_23_42/0.4)] sm:h-[6.5rem]"
      >
        <div className="absolute inset-x-4 top-2 h-[4px] rounded-full bg-white/70" />
        <div className="absolute inset-x-4 bottom-2 h-[4px] rounded-full bg-white/70" />
        <div
          className="absolute inset-x-4 inset-y-4 rounded-md"
          style={{
            backgroundImage: `repeating-linear-gradient(
              90deg,
              #f8fafc 0px,
              #f8fafc 22px,
              #3b4456 22px,
              #3b4456 40px
            )`,
          }}
        />
        <div
          className="absolute top-1/2 z-10 will-change-transform"
          style={{
            left: travelPx,
            transform: `translateY(-58%) scaleX(${facing})`,
            transformOrigin: "center center",
          }}
        >
          <WalkingAdmin phase={progress * 10} walking={walking} />
        </div>
      </div>
    </div>
  );
}

export function HomeJourneySection() {
  const t = useTranslations("home.journey");
  const steps = useMemo(() => t.raw("steps") as JourneyStep[], [t]);
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useSmoothScrollProgress(sectionRef, true, 0.16);
  const storyProgress = Math.min(1, progress / 0.86);
  const activeStep = Math.min(
    steps.length - 1,
    Math.floor(storyProgress * steps.length + 0.001),
  );

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="relative border-y border-border/40 bg-gradient-to-b from-background via-slate-50/70 to-background px-4 py-16 md:h-[320vh] md:py-0 dark:from-surface-lowest dark:via-surface-low dark:to-surface-lowest"
    >
      <div className="pointer-events-none absolute -left-32 top-1/4 size-72 rounded-full bg-primary/10 blur-[100px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 size-96 rounded-full bg-sky-400/10 blur-[110px]" />

      <div className="relative z-10 mx-auto flex max-w-container flex-col md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:justify-center md:py-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
            <Sparkles className="size-3.5" aria-hidden />
            {t("eyebrow")}
          </span>

          <h2 className="mt-4 text-balance text-2xl font-extrabold leading-[1.12] tracking-tight text-foreground md:mt-5 md:text-[2.15rem]">
            {t("title")}{" "}
            <span className="bg-gradient-to-r from-primary via-sky-500 to-primary bg-clip-text text-transparent">
              {t("titleAccent")}
            </span>
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {t("lead")}
          </p>
        </div>

        <div className="mt-6 md:mt-8">
          <HorizontalZebra progress={storyProgress} />
        </div>

        <ol className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:mt-7">
          {steps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? Sparkles;
            const revealed =
              index === 0 || storyProgress >= index / steps.length - 0.02;
            const isActive = index === activeStep;

            return (
              <li
                key={step.title}
                className={cn(
                  "transition-all duration-500",
                  revealed
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-4 opacity-0",
                )}
              >
                <div
                  className={cn(
                    "flex h-full gap-4 rounded-2xl border p-4 shadow-[0_14px_40px_-24px_rgb(15_23_42/0.2)] sm:gap-5 sm:p-5",
                    isActive && revealed
                      ? "border-primary/40 bg-white shadow-[0_18px_45px_-20px_rgb(37_99_235/0.28)] dark:bg-surface-low/95"
                      : "border-border/60 bg-white/85 dark:border-white/10 dark:bg-surface-low/90",
                  )}
                >
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-primary-foreground shadow-md",
                      isActive && revealed ? "bg-primary" : "bg-primary/75",
                    )}
                  >
                    {index + 1}
                  </div>

                  <div className="min-w-0">
                    <div className="mb-2 flex size-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                      <Icon className="size-4" aria-hidden />
                    </div>
                    <h3 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex justify-center md:mt-7">
          <Button
            size="lg"
            render={<Link href="/register" />}
            className="h-12 rounded-xl bg-foreground px-8 text-sm font-semibold text-background shadow-lg shadow-slate-900/15 hover:bg-foreground/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
          >
            {t("cta")}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}