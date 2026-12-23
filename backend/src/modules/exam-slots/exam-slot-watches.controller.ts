import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import type { AuthUser } from '../auth/dto/auth-types';
import {
  DeleteExamSlotWatchDto,
  UpsertExamSlotWatchDto,
} from './dto/exam-slots.dto';
import { ExamSlotsService } from './exam-slots.service';

@Controller('exam-slot-watches')
@UseGuards(JwtAuthGuard)
export class ExamSlotWatchesController {
  constructor(private readonly examSlots: ExamSlotsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.examSlots.listWatches(user.userId);
  }

  @Post()
  upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertExamSlotWatchDto) {
    return this.examSlots.upsertWatches(user.userId, dto);
  }

  @Delete()
  remove(@CurrentUser() user: AuthUser, @Body() dto: DeleteExamSlotWatchDto) {
    return this.examSlots.deleteWatch(user.userId, dto);
  }
}
