/**
 * Copy Quiz content from main backend DB → theory tickets DB.
 *
 *   SOURCE_DATABASE_URL=... TARGET_DATABASE_URL=... node scripts/migrate-quiz-to-tickets.mjs
 *
 * QuizAttempt rows are not migrated. Each Quiz becomes one Ticket (number 1..n by createdAt).
 */
import 'dotenv/config';
import pg from 'pg';

const sourceUrl =
  process.env.SOURCE_DATABASE_URL?.trim() ||
  process.env.PRODUCTION_DATABASE_URL?.trim();
const targetUrl =
  process.env.TARGET_DATABASE_URL?.trim() ||
  process.env.DATABASE_URL?.trim();

if (!sourceUrl || !targetUrl) {
  console.error(
    'Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL (or DATABASE_URL for target).',
  );
  process.exit(1);
}

const source = new pg.Client({ connectionString: sourceUrl });
const target = new pg.Client({ connectionString: targetUrl });

async function main() {
  await source.connect();
  await target.connect();

  const quizzes = (
    await source.query(
      `SELECT id, title, description, status, "publishedAt", "createdAt"
       FROM "Quiz"
       ORDER BY "createdAt" ASC`,
    )
  ).rows;

  console.log(`Found ${quizzes.length} quiz(es) in source.`);

  let ticketNumber = 1;

  for (const quiz of quizzes) {
    const existing = await target.query(
      `SELECT id FROM "Ticket" WHERE number = $1`,
      [ticketNumber],
    );
    if (existing.rowCount > 0) {
      console.log(`Skip ticket number ${ticketNumber} (already exists).`);
      ticketNumber += 1;
      continue;
    }

    const ticketStatus =
      quiz.status === 'PUBLISHED'
        ? 'PUBLISHED'
        : quiz.status === 'ARCHIVED'
          ? 'ARCHIVED'
          : 'DRAFT';

    const ticketInsert = await target.query(
      `INSERT INTO "Ticket" (id, number, title, description, category, status, "publishedAt", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, $2, $3, 'PRACTICE_QUIZ'::"TicketCategory", $4::"TicketStatus", $5, NOW(), NOW())
       RETURNING id`,
      [
        ticketNumber,
        quiz.title,
        quiz.description,
        ticketStatus,
        quiz.publishedAt,
      ],
    );
    const ticketId = ticketInsert.rows[0].id;

    const questions = (
      await source.query(
        `SELECT id, "sortOrder", prompt, "imageUrl", explanation
         FROM "Question"
         WHERE "quizId" = $1
         ORDER BY "sortOrder" ASC`,
        [quiz.id],
      )
    ).rows;

    for (const question of questions) {
      const questionInsert = await target.query(
        `INSERT INTO "Question" (id, "ticketId", "sortOrder", prompt, "imageUrl", explanation, "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW(), NOW())
         RETURNING id`,
        [
          ticketId,
          question.sortOrder,
          question.prompt,
          question.imageUrl,
          question.explanation,
        ],
      );
      const newQuestionId = questionInsert.rows[0].id;

      const options = (
        await source.query(
          `SELECT id, "sortOrder", text FROM "QuestionOption"
           WHERE "questionId" = $1 ORDER BY "sortOrder" ASC`,
          [question.id],
        )
      ).rows;

      const oldCorrect = (
        await source.query(
          `SELECT "correctOptionId" FROM "Question" WHERE id = $1`,
          [question.id],
        )
      ).rows[0]?.correctOptionId;

      const idMap = new Map();

      for (const option of options) {
        const optInsert = await target.query(
          `INSERT INTO "QuestionOption" (id, "questionId", "sortOrder", text, "createdAt", "updatedAt")
           VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
           RETURNING id`,
          [newQuestionId, option.sortOrder, option.text],
        );
        idMap.set(option.id, optInsert.rows[0].id);
      }

      const newCorrect = oldCorrect ? idMap.get(oldCorrect) : null;
      if (newCorrect) {
        await target.query(
          `UPDATE "Question" SET "correctOptionId" = $1 WHERE id = $2`,
          [newCorrect, newQuestionId],
        );
      }
    }

    console.log(
      `Migrated quiz "${quiz.title}" → ticket #${ticketNumber} (${questions.length} questions).`,
    );
    ticketNumber += 1;
  }

  console.log('Done.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await source.end().catch(() => undefined);
    await target.end().catch(() => undefined);
  });