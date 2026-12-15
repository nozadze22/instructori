import type { PlayerQuestion } from "@/features/quizzes/api/quizzes";

export function isQuestionAnswered(question: PlayerQuestion) {
  return Boolean(question.selectedOptionId);
}

export function firstUnansweredIndex(questions: PlayerQuestion[]) {
  const index = questions.findIndex((question) => !isQuestionAnswered(question));
  return index >= 0 ? index : 0;
}

/** პირველი უპასუხო `fromIndex`-ის შემდეგ; თუ აღარაა — ციკლურად თავიდან. */
export function nextUnansweredIndex(
  questions: PlayerQuestion[],
  fromIndex: number,
): number | null {
  for (let i = fromIndex + 1; i < questions.length; i++) {
    if (!isQuestionAnswered(questions[i])) return i;
  }
  for (let i = 0; i < fromIndex; i++) {
    if (!isQuestionAnswered(questions[i])) return i;
  }
  return null;
}

export function countUnanswered(questions: PlayerQuestion[]) {
  return questions.filter((question) => !isQuestionAnswered(question)).length;
}