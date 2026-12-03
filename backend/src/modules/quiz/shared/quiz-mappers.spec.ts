import {
  toAttemptResult,
  toPlayerAttempt,
  toPublicQuizDetail,
} from './quiz-mappers';

describe('quiz-mappers', () => {
  const optionsSnapshot = [
    { id: 'a', sortOrder: 0, text: 'A' },
    { id: 'b', sortOrder: 1, text: 'B' },
    { id: 'c', sortOrder: 2, text: 'C' },
    { id: 'd', sortOrder: 3, text: 'D' },
  ];

  it('does not expose correct answers in public quiz detail', () => {
    const detail = toPublicQuizDetail({
      id: 'quiz-1',
      title: 'Demo',
      slug: 'demo',
      description: null,
      publishedAt: new Date(),
      questions: [
        {
          id: 'q1',
          sortOrder: 1,
          prompt: 'Q1',
          imageUrl: null,
          options: optionsSnapshot,
        },
      ],
    });

    const serialized = JSON.stringify(detail);
    expect(serialized).not.toContain('correctOption');
    expect(serialized).not.toContain('explanation');
    expect(serialized).not.toContain('isCorrect');
    expect(detail.questions[0]?.options).toEqual([
      { id: 'a', text: 'A', sortOrder: 0 },
      { id: 'b', text: 'B', sortOrder: 1 },
      { id: 'c', text: 'C', sortOrder: 2 },
      { id: 'd', text: 'D', sortOrder: 3 },
    ]);
  });

  it('does not expose correct answers in player payload', () => {
    const player = toPlayerAttempt({
      id: 'att-1',
      status: 'IN_PROGRESS',
      quizId: 'quiz-1',
      quiz: { title: 'Demo', slug: 'demo' },
      answers: [
        {
          questionId: 'q1',
          sortOrder: 1,
          promptSnapshot: 'Q1',
          imageUrlSnapshot: null,
          optionsSnapshot,
          selectedOptionId: 'a',
        },
      ],
    });

    const serialized = JSON.stringify(player);
    expect(serialized).not.toContain('correctOption');
    expect(serialized).not.toContain('isCorrect');
    expect(player.questions[0]?.options).toEqual([
      { id: 'a', text: 'A', sortOrder: 0 },
      { id: 'b', text: 'B', sortOrder: 1 },
      { id: 'c', text: 'C', sortOrder: 2 },
      { id: 'd', text: 'D', sortOrder: 3 },
    ]);
  });

  it('exposes correct answers only in result payload', () => {
    const result = toAttemptResult({
      id: 'att-1',
      quizId: 'quiz-1',
      quiz: { title: 'Demo', slug: 'demo' },
      status: 'COMPLETED',
      scorePercent: 100,
      correctCount: 1,
      incorrectCount: 0,
      completedAt: new Date(),
      answers: [
        {
          questionId: 'q1',
          sortOrder: 1,
          promptSnapshot: 'Q1',
          imageUrlSnapshot: null,
          explanationSnapshot: 'Because',
          optionsSnapshot,
          correctOptionIdSnapshot: 'a',
          selectedOptionId: 'a',
        },
      ],
    });

    expect(result.items[0]?.correctOptionId).toBe('a');
    expect(result.items[0]?.isCorrect).toBe(true);
    expect(result.items[0]?.explanation).toBe('Because');
  });
});
