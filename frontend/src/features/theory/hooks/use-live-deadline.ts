"use client";

import { useEffect, useState } from "react";

export function useLiveDeadline(deadlineIso: string | undefined) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!deadlineIso) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadlineIso]);

  if (!deadlineIso) {
    return { remainingMs: null as null, expired: false, label: null as null };
  }

  const remainingMs = Math.max(
    0,
    new Date(deadlineIso).getTime() - nowMs,
  );
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const label = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return {
    remainingMs,
    expired: remainingMs <= 0,
    label,
  };
}