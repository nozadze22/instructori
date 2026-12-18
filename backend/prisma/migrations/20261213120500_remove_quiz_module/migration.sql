-- Quiz domain moved to theory microservice.
DROP TABLE IF EXISTS "AttemptAnswer";
DROP TABLE IF EXISTS "QuizAttempt";
DROP TABLE IF EXISTS "QuestionOption";
DROP TABLE IF EXISTS "Question";
DROP TABLE IF EXISTS "Quiz";
DROP TYPE IF EXISTS "QuizAttemptStatus";
DROP TYPE IF EXISTS "QuizStatus";