import { Module } from '@nestjs/common';
import { StorageModule } from '../../storage/storage.module';
import { AdminQuizController } from './admin/admin-quiz.controller';
import { AdminQuizService } from './admin/admin-quiz.service';
import { AttemptsController } from './user/attempts.controller';
import { AttemptsService } from './user/attempts.service';
import { QuizController } from './user/quiz.controller';
import { QuizService } from './user/quiz.service';

@Module({
  imports: [StorageModule],
  controllers: [
    AdminQuizController,
    AttemptsController,
    QuizController,
  ],
  providers: [AdminQuizService, QuizService, AttemptsService],
  exports: [AdminQuizService, QuizService, AttemptsService],
})
export class QuizModule {}
