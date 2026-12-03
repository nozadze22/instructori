import {
  assertQuizPublishable,
  computeQuizScore,
  slugifyQuizTitle,
} from './quiz-validation';

describe('quiz-validation', () => {
  const makeQuestions = (count: number, broken?: Partial<{
    options: number;
    correct: boolean;
    emptyPrompt: boolean;
  }>) =>
    Array.from({ length: count }, (_, index) => {
      const optionCount = broken?.options ?? 4;
      const options = Array.from({ length: optionCount }, (_, optionIndex) => ({
        id: `o-${index}-${optionIndex}`,
        sortOrder: optionIndex,
        text: `Option ${optionIndex + 1}`,
      }));
      return {
        id: `q-${index}`,
        sortOrder: index + 1,
        prompt: broken?.emptyPrompt ? '   ' : `Question ${index + 1}`,
        correctOptionId:
          broken?.correct === false ? null : (options[0]?.id ?? null),
        options,
      };
    });

  it('accepts a valid 20-question quiz', () => {
    expect(() => assertQuizPublishable(makeQuestions(20))).not.toThrow();
  });

  it('rejects fewer than 20 questions', () => {
    expect(() => assertQuizPublishable(makeQuestions(19))).toThrow(
      /exactly 20 questions/,
    );
  });

  it('rejects more than 20 questions', () => {
    expect(() => assertQuizPublishable(makeQuestions(21))).toThrow(
      /exactly 20 questions/,
    );
  });

  it('rejects invalid option counts', () => {
    expect(() =>
      assertQuizPublishable(makeQuestions(20, { options: 3 })),
    ).toThrow(/exactly 4 options/);
  });

  it('rejects missing correct option', () => {
    expect(() =>
      assertQuizPublishable(makeQuestions(20, { correct: false })),
    ).toThrow(/no correct option/);
  });

  it('rejects empty prompts', () => {
    expect(() =>
      assertQuizPublishable(makeQuestions(20, { emptyPrompt: true })),
    ).toThrow(/missing a prompt/);
  });

  it('computes score as (correct/20)*100', () => {
    expect(computeQuizScore(20)).toEqual({
      total: 20,
      correctCount: 20,
      incorrectCount: 0,
      scorePercent: 100,
    });
    expect(computeQuizScore(10)).toEqual({
      total: 20,
      correctCount: 10,
      incorrectCount: 10,
      scorePercent: 50,
    });
    expect(computeQuizScore(0)).toEqual({
      total: 20,
      correctCount: 0,
      incorrectCount: 20,
      scorePercent: 0,
    });
  });

  it('slugifies titles', () => {
    expect(slugifyQuizTitle('Hello World')).toBe('hello-world');
  });
});
