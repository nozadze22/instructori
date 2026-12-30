import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { AdminTicketsController } from './modules/admin/admin-tickets.controller';
import { AdminTicketsService } from './modules/admin/admin-tickets.service';
import { AssistantSecretGuard } from './modules/assistant/assistant-secret.guard';
import { AssistantTheoryController } from './modules/assistant/assistant-theory.controller';
import { AssistantTheoryService } from './modules/assistant/assistant-theory.service';
import { ExamAttemptsController } from './modules/exam/exam-attempts.controller';
import { ExamController } from './modules/exam/exam.controller';
import { PublicExamController } from './modules/exam/public-exam.controller';
import { ExamService } from './modules/exam/exam.service';
import { PublicTicketsController } from './modules/tickets/public-tickets.controller';
import { TicketsController } from './modules/tickets/tickets.controller';
import { TheoryBankService } from './modules/tickets/theory-bank.service';
import { TicketsService } from './modules/tickets/tickets.service';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [
    PublicTicketsController,
    PublicExamController,
    TicketsController,
    ExamController,
    ExamAttemptsController,
    AdminTicketsController,
    AssistantTheoryController,
  ],
  providers: [
    TicketsService,
    TheoryBankService,
    ExamService,
    AdminTicketsService,
    AssistantTheoryService,
    AssistantSecretGuard,
  ],
})
export class TheoryModule {}