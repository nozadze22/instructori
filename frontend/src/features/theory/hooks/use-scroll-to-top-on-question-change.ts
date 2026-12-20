import { useEffect, useRef } from "react";

/** კითხვის ნომრის შეცვლისას (pagination, შემდეგი/წინა) გვერდი ზემოთ აგდებს. */
export function useScrollToTopOnQuestionChange(questionIndex: number) {
  const skipInitial = useRef(true);

  useEffect(() => {
    if (skipInitial.current) {
      skipInitial.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [questionIndex]);
}