import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccessGuard } from '../../auth/auth_guard/access.guard';
import { JwtAuthGuard } from '../../auth/auth_guard/auth_guard';
import { CurrentUser } from '../../auth/auth_guard/current_user_decorator';
import { RolesGuard } from '../../auth/auth_guard/guard';
import { Roles } from '../../auth/auth_guard/roles.decorator';
import type { AuthUser } from '../../auth/dto/auth-types';
import { AttemptsService } from './attempts.service';
import { SaveAttemptAnswerDto } from './dto/quiz-attempt.dto';

@Controller('quizzes/attempts')
@UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
@Roles('USER')
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Get(':attemptId')
  getAttempt(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.attemptsService.getAttemptForPlayer(user, attemptId);
  }

  @Put(':attemptId/answers/:questionId')
  saveAnswer(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() dto: SaveAttemptAnswerDto,
  ) {
    return this.attemptsService.saveAnswer(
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
    return this.attemptsService.submit(user, attemptId);
  }

  @Get(':attemptId/result')
  getResult(
    @CurrentUser() user: AuthUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.attemptsService.getResult(user, attemptId);
  }
}
