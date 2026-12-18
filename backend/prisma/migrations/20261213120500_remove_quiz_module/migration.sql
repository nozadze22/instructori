-- Quiz domain moved to theory microservice.
DROP TABLE IF EXISTS "AttemptAnswer";
DROP TABLE IF EXISTS "QuizAttempt";

-- Question.correctOptionId references QuestionOption; drop before QuestionOption.
ALTER TABLE "Question" DROP CONSTRAINT IF EXISTS "Question_correctOptionId_fkey";
DROP INDEX IF EXISTS "Question_correctOptionId_key";

DROP TABLE IF EXISTS "QuestionOption";
DROP TABLE IF EXISTS "Question";
DROP TABLE IF EXISTS "Quiz";
DROP TYPE IF EXISTS "QuizAttemptStatus";
DROP TYPE IF EXISTS "QuizStatus";