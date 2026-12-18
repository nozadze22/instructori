/** Must match backend `QUIZ_MAX_ATTEMPTS_PER_USER`. */
export const QUIZ_MAX_ATTEMPTS_PER_USER = 5;

export function quizAnswerKeyDeepLink(slug: string) {
  const params = new URLSearchParams({
    open: slug,
    mode: "answer-key",
  });
  return `/kvizi?${params.toString()}#quizzes`;
}