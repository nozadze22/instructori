import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AccessGuard } from '../../auth/access.guard';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { AuthUser } from '../../auth/auth-types';
import { parseLicenseCategory } from '../shared/theory-config';
import { StartExamDto } from './dto/exam-attempt.dto';
import { ExamService } from './exam.service';

@Controller('exam')
@UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
@Roles('USER')
export class ExamController {
  constructor(private readonly examService: ExamService) {}

  @Post('start')
  start(@CurrentUser() user: AuthUser, @Body() dto: StartExamDto) {
    return this.examService.start(
      user,
      parseLicenseCategory(dto.licenseCategory),
    );
  }

  @Get('my-attempts')
  myAttempts(
    @CurrentUser() user: AuthUser,
    @Query('license') license?: string,
  ) {
    return this.examService.listMyAttempts(
      user,
      license ? parseLicenseCategory(license) : undefined,
    );
  }

  @Get('student-state')
  studentState(
    @CurrentUser() user: AuthUser,
    @Query('license') license?: string,
  ) {
    return this.examService.getStudentState(
      user,
      parseLicenseCategory(license),
    );
  }
}
