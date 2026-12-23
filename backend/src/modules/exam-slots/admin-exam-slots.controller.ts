import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { RolesGuard } from '../auth/auth_guard/guard';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { ExamSlotsService } from './exam-slots.service';

@Controller('admin/exam-slots')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminExamSlotsController {
  constructor(private readonly examSlots: ExamSlotsService) {}

  @Get()
  status() {
    return this.examSlots.getAdminStatus();
  }

  @Post('sync')
  syncNow() {
    return this.examSlots.startSync();
  }
}