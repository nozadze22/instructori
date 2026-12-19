"use client";

import { useSyncExternalStore } from "react";

/** Updated only on interval ticks — getSnapshot must stay stable between notifications. */
let clockSnapshotMs = 0;

function subscribeToClock(onStoreChange: () => void) {
  clockSnapshotMs = Date.now();
  const timer = window.setInterval(() => {
    clockSnapshotMs = Date.now();
    onStoreChange();
  }, 1000);
  return () => window.clearInterval(timer);
}

function readClockSnapshot() {
  if (clockSnapshotMs === 0) clockSnapshotMs = Date.now();
  return clockSnapshotMs;
}

const noopSubscribe = () => () => {};

export function useLiveDeadline(deadlineIso: string | undefined) {
  const nowMs = useSyncExternalStore(
    deadlineIso ? subscribeToClock : noopSubscribe,
    readClockSnapshot,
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