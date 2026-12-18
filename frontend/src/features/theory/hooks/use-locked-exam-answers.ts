"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import type { PlayerQuestion } from "@/features/quizzes/api/quizzes";

/** ერთი არჩევანი კითხვაზე — ჩაკეტვა კლიკისთანავე (სინქრონულად), სერვერის პასუხამდე. */
export function useLockedExamAnswers(questions: PlayerQuestion[] | undefined) {
  const clientLockedRef = useRef(new Set<string>());
  const [revision, setRevision] = useState(0);

  const serverLockedIds = useMemo(() => {
    const locked = new Set<string>();
    for (const question of questions ?? []) {
      if (question.selectedOptionId) {
        locked.add(question.questionId);
      }
    }
    return locked;
  }, [questions]);

  const isLocked = useCallback(
    (questionId: string) => {
      void revision;
      return (
        serverLockedIds.has(questionId) ||
        clientLockedRef.current.has(questionId)
      );
    },
    [revision, serverLockedIds],
  );

  const lock = useCallback(
    (questionId: string) => {
      if (isLocked(questionId)) return false;
      clientLockedRef.current.add(questionId);
      setRevision((value) => value + 1);
      return true;
    },
    [isLocked],
  );

  const unlock = useCallback((questionId: string) => {
    if (!clientLockedRef.current.delete(questionId)) return;
    setRevision((value) => value + 1);
  }, []);

  return { isLocked, lock, unlock };
}