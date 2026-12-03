import { Injectable, NotFoundException } from '@nestjs/common';
import { QuizStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { toPublicQuiz, toPublicQuizDetail } from '../shared/quiz-mappers';

@Injectable()
export class QuizService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublished() {
    const quizzes = await this.prisma.quiz.findMany({
      where: { status: QuizStatus.PUBLISHED },
      orderBy: [{ publishedAt: 'desc' }, { title: 'asc' }],
    });
    return quizzes.map(toPublicQuiz);
  }

  async getPublishedBySlug(slug: string) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { slug, status: QuizStatus.PUBLISHED },
      include: {
        questions: {
          include: {
            options: {
              select: { id: true, sortOrder: true, text: true },
            },
          },
        },
      },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return toPublicQuizDetail(quiz);
  }
}
