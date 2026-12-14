"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { PlayerQuestion } from "@/features/quizzes/api/quizzes";

/** ერთი არჩევანი კითხვაზე — ჩაკეტვა კლიკისთანავე (სინქრონულად), სერვერის პასუხამდე. */
export function useLockedExamAnswers(questions: PlayerQuestion[] | undefined) {
  const lockedRef = useRef(new Set<string>());
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!questions?.length) return;
    let changed = false;
    for (const question of questions) {
      if (
        question.selectedOptionId &&
        !lockedRef.current.has(question.questionId)
      ) {
        lockedRef.current.add(question.questionId);
        changed = true;
      }
    }
    if (changed) setRevision((value) => value + 1);
  }, [questions]);

  const isLocked = useCallback((questionId: string) => {
    void revision;
    return lockedRef.current.has(questionId);
  }, [revision]);

  const lock = useCallback((questionId: string) => {
    if (lockedRef.current.has(questionId)) return false;
    lockedRef.current.add(questionId);
    setRevision((value) => value + 1);
    return true;
  }, []);

  const unlock = useCallback((questionId: string) => {
    if (!lockedRef.current.delete(questionId)) return;
    setRevision((value) => value + 1);
  }, []);

  return { isLocked, lock, unlock };
}