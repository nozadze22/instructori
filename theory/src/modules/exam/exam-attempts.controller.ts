import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccessGuard } from '../../auth/access.guard';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { AuthUser } from '../../auth/auth-types';
import { SaveExamAnswerDto } from './dto/exam-attempt.dto';
import { ExamService } from './exam.service';

@Controller('exam/attempts')
@UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
@Roles('USER')
export class ExamAttemptsController {
  constructor(private readonly examService: ExamService) {}

  @Get(':attemptId')
  getAttempt(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examService.getAttemptForPlayer(user, attemptId);
  }

  @Put(':attemptId/answers/:questionId')
  saveAnswer(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() dto: SaveExamAnswerDto,
  ) {
    return this.examService.saveAnswer(
      user,
      attemptId,
      questionId,
      dto.selectedOptionId,
    );
  }

  @Post(':attemptId/submit')
  submit(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examService.submit(user, attemptId);
  }

  @Get(':attemptId/result')
  getResult(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examService.getResult(user, attemptId);
  }
}