"use client";

import { useEffect, useState } from "react";

/**
 * Gradually reveals streamed assistant text between transport chunks so replies
 * feel typed in rather than pasted in one block.
 */
export function useStreamReveal(
  text: string,
  streaming: boolean,
  resetKey: string,
): string {
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    setRevealed(0);
  }, [resetKey]);

  useEffect(() => {
    if (!streaming) {
      setRevealed(text.length);
    }
  }, [streaming, text.length]);

  useEffect(() => {
    if (!streaming || revealed >= text.length) {
      return;
    }

    const id = window.setInterval(() => {
      setRevealed((prev) => {
        if (prev >= text.length) {
          return prev;
        }
        const gap = text.length - prev;
        const step = gap > 96 ? 8 : gap > 40 ? 5 : gap > 12 ? 3 : 1;
        return Math.min(text.length, prev + step);
      });
    }, 12);

    return () => window.clearInterval(id);
  }, [streaming, text.length, revealed, text]);

  return streaming ? text.slice(0, revealed) : text;
}