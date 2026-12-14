"use client";

import { useEffect, useRef } from "react";

/** წინასწარ ტვირთავს შემდეგი კითხვების სურათებს (ბრაუზერის cache). */
export function usePrefetchTheoryImages(urls: Array<string | null | undefined>) {
  const doneRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const raw of urls) {
      const src = raw?.trim();
      if (!src || doneRef.current.has(src)) continue;
      doneRef.current.add(src);
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    }
  }, [urls]);
}