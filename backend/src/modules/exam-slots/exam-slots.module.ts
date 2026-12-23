import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminExamSlotsController } from './admin-exam-slots.controller';
import { ExamSlotWatchesController } from './exam-slot-watches.controller';
import { ExamSlotsService } from './exam-slots.service';

@Module({
  imports: [AuthModule],
  controllers: [ExamSlotWatchesController, AdminExamSlotsController],
  providers: [ExamSlotsService],
})
export class ExamSlotsModule {}