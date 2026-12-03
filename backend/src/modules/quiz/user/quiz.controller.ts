import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../auth/auth_guard/access.guard';
import { JwtAuthGuard } from '../../auth/auth_guard/auth_guard';
import { CurrentUser } from '../../auth/auth_guard/current_user_decorator';
import { RolesGuard } from '../../auth/auth_guard/guard';
import { Roles } from '../../auth/auth_guard/roles.decorator';
import type { AuthUser } from '../../auth/dto/auth-types';
import { AttemptsService } from './attempts.service';
import { QuizService } from './quiz.service';

@Controller('quizzes')
export class QuizController {
  constructor(
    private readonly quizService: QuizService,
    private readonly attemptsService: AttemptsService,
  ) {}

  @Get()
  listPublished() {
    return this.quizService.listPublished();
  }

  @Get('my-attempts')
  @UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
  @Roles('USER')
  myAttempts(@CurrentUser() user: AuthUser) {
    return this.attemptsService.listMyAttempts(user);
  }

  @Get('student-state')
  @UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
  @Roles('USER')
  studentState(@CurrentUser() user: AuthUser) {
    return this.attemptsService.getStudentState(user);
  }

  @Get(':slug/answer-key')
  @UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
  @Roles('USER')
  answerKey(@CurrentUser() user: AuthUser, @Param('slug') slug: string) {
    return this.attemptsService.getAnswerKeyForUser(user, slug);
  }

  @Post(':id/start')
  @UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
  @Roles('USER')
  start(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.attemptsService.start(user, id);
  }

  @Get(':slug')
  getBySlug(@Param('slug') slug: string) {
    return this.quizService.getPublishedBySlug(slug);
  }
}
