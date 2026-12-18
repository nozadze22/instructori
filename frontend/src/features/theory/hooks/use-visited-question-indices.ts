import { useCallback, useEffect, useState } from "react";

function readStored(key: string): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((n): n is number => typeof n === "number" && n >= 0),
    );
  } catch {
    return new Set();
  }
}

/** Tracks which question indices were opened (persists for the browser tab). */
export function useVisitedQuestionIndices(
  storageKey: string,
  activeIndex: number,
) {
  const [visited, setVisited] = useState<Set<number>>(() => {
    const stored = readStored(storageKey);
    stored.add(activeIndex);
    return stored;
  });

  const [trackedActiveIndex, setTrackedActiveIndex] = useState(activeIndex);
  if (activeIndex !== trackedActiveIndex) {
    setTrackedActiveIndex(activeIndex);
    setVisited((prev) => {
      if (prev.has(activeIndex)) return prev;
      const next = new Set(prev);
      next.add(activeIndex);
      return next;
    });
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...visited]));
    } catch {
      /* quota / private mode */
    }
  }, [storageKey, visited]);

  const isVisited = useCallback(
    (index: number) => visited.has(index),
    [visited],
  );

  return { isVisited, visitedCount: visited.size };
}