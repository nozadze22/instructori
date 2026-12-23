import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { InternalExamSlotsController } from '../../internal/internal-exam-slots.controller';
import { LicenseInternalSecretGuard } from '../../internal/license-internal-secret.guard';
import { ExamSlotsScheduler } from './exam-slots.scheduler';
import { ExamSlotsService } from './exam-slots.service';
import { ExamSlotsSyncService } from './exam-slots-sync.service';
import { PublicExamSlotsController } from './public-exam-slots.controller';
import { SaExamBookingClient } from './sa-exam-booking.client';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [PublicExamSlotsController, InternalExamSlotsController],
  providers: [
    ExamSlotsService,
    ExamSlotsSyncService,
    ExamSlotsScheduler,
    SaExamBookingClient,
    LicenseInternalSecretGuard,
  ],
})
export class ExamSlotsModule {}