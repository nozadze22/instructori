"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function measureProgress(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const runway = Math.max(rect.height - vh, 1);
  return clamp(-rect.top / runway, 0, 1);
}

/** Raw scroll progress through a block (0–1). */
export function useScrollThroughProgress(
  targetRef: RefObject<HTMLElement | null>,
  enabled = true,
) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const el = targetRef.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      setProgress(measureProgress(el));
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled, targetRef]);

  return progress;
}

/** Eased follow — smooth marker without laggy jumps. */
export function useSmoothScrollProgress(
  targetRef: RefObject<HTMLElement | null>,
  enabled = true,
  ease = 0.11,
) {
  const raw = useScrollThroughProgress(targetRef, enabled);
  const target = useRef(0);
  const [smooth, setSmooth] = useState(0);

  useEffect(() => {
    target.current = raw;
  }, [raw]);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const tick = () => {
      setSmooth((current) => {
        const diff = target.current - current;
        if (Math.abs(diff) < 0.0006) return target.current;
        return current + diff * ease;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [ease, enabled]);

  return smooth;
}