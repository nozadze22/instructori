"use client";

import { useSyncExternalStore } from "react";

function subscribeToClock(onStoreChange: () => void) {
  const timer = window.setInterval(onStoreChange, 1000);
  return () => window.clearInterval(timer);
}

function readClock() {
  return Date.now();
}

export function useLiveDeadline(deadlineIso: string | undefined) {
  const nowMs = useSyncExternalStore(
    deadlineIso ? subscribeToClock : () => () => {},
    readClock,
    () => 0,
  );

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