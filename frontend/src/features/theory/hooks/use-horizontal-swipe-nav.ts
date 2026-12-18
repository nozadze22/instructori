import { useRef, type TouchEvent } from "react";

type SwipeNavOptions = {
  onPrev?: () => void;
  onNext?: () => void;
  /** Minimum horizontal movement (px). */
  threshold?: number;
  enabled?: boolean;
};

/**
 * Touch swipe: left → next, right → prev (ignores mostly-vertical drags).
 */
export function useHorizontalSwipeNav({
  onPrev,
  onNext,
  threshold = 48,
  enabled = true,
}: SwipeNavOptions) {
  const start = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (event: TouchEvent) => {
    if (!enabled) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    start.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (!enabled || !start.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - start.current.x;
    const dy = touch.clientY - start.current.y;
    start.current = null;

    if (Math.abs(dx) < threshold) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;

    if (dx < 0) onNext?.();
    else onPrev?.();
  };

  const onTouchCancel = () => {
    start.current = null;
  };

  return { onTouchStart, onTouchEnd, onTouchCancel };
}