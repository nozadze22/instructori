/** Max user questions in one assistant thread (ChatGPT-style rollover). */
export const ASSISTANT_MAX_USER_QUESTIONS = 40;

export function countUserQuestions(
  messages: Array<{ role?: string }>,
): number {
  return messages.filter((message) => message.role === "user").length;
}
