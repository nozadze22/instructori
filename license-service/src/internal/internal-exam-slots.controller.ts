import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ExamSlotsService } from '../modules/exam-slots/exam-slots.service';
import { ExamSlotsSyncService } from '../modules/exam-slots/exam-slots-sync.service';
import { LicenseInternalSecretGuard } from './license-internal-secret.guard';

@Controller('internal/exam-slots')
@UseGuards(LicenseInternalSecretGuard)
export class InternalExamSlotsController {
  constructor(
    private readonly examSlots: ExamSlotsService,
    private readonly sync: ExamSlotsSyncService,
  ) {}

  @Get()
  status() {
    return this.examSlots.getAdminStatus(this.sync.isRunning());
  }

  @Post('sync')
  syncNow() {
    return this.sync.startFullSync();
  }
}