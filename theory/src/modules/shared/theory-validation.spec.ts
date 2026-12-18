import { computeExamScore } from './theory-validation';

describe('computeExamScore', () => {
  const config = { questionCount: 30, maxErrors: 3, timeLimitSeconds: 1800 };

  it('passes when incorrect count is within limit', () => {
    const result = computeExamScore(28, 30, config);
    expect(result.passed).toBe(true);
    expect(result.incorrectCount).toBe(2);
  });

  it('fails when incorrect count exceeds limit', () => {
    const result = computeExamScore(26, 30, config);
    expect(result.passed).toBe(false);
    expect(result.incorrectCount).toBe(4);
  });
});