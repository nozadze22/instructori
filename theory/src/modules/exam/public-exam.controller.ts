import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { parseLicenseCategory } from '../shared/theory-config';
import { SaveExamAnswerDto, StartExamDto } from './dto/exam-attempt.dto';
import {
  ensureGuestCookie,
  guestOwnerId,
} from './guest-exam.util';
import { ExamService } from './exam.service';

/** თეორიის გამოცდა — უფასო, ავტორიზაციის გარეშე (ანონიმური cookie). */
@Controller('public/exam')
export class PublicExamController {
  constructor(private readonly examService: ExamService) {}

  private resolveOwner(req: Request, res: Response): string {
    const guestId = ensureGuestCookie(req, res);
    return guestOwnerId(guestId);
  }

  @Get('state')
  state(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Query('license') license?: string,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.getExamStateForOwner(
      ownerUserId,
      parseLicenseCategory(license),
    );
  }

  @Post('start')
  start(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: StartExamDto,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.startForOwner(
      ownerUserId,
      parseLicenseCategory(dto.licenseCategory),
    );
  }

  @Post('abandon')
  abandon(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() dto: StartExamDto,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.abandonInProgressForOwner(
      ownerUserId,
      parseLicenseCategory(dto.licenseCategory),
    );
  }

  @Get('attempts/:attemptId')
  getAttempt(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.getAttemptForOwner(ownerUserId, attemptId);
  }

  @Put('attempts/:attemptId/answers/:questionId')
  saveAnswer(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() dto: SaveExamAnswerDto,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.saveAnswerForOwner(
      ownerUserId,
      attemptId,
      questionId,
      dto.selectedOptionId,
    );
  }

  @Post('attempts/:attemptId/submit')
  submit(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    return this.examService.submitForOwner(ownerUserId, attemptId);
  }

  @Get('attempts/:attemptId/result')
  getResult(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
    @Query('page') page?: string,
    @Query('perPage') perPage?: string,
  ) {
    const ownerUserId = this.resolveOwner(req, res);
    const parsedPage = page != null && page !== '' ? Number(page) : undefined;
    const parsedPerPage =
      perPage != null && perPage !== '' ? Number(perPage) : undefined;
    const hasPagination =
      Number.isFinite(parsedPage) || Number.isFinite(parsedPerPage);
    return this.examService.getResultForOwner(
      ownerUserId,
      attemptId,
      hasPagination
        ? {
            page: Number.isFinite(parsedPage) ? parsedPage : 1,
            perPage: Number.isFinite(parsedPerPage) ? parsedPerPage : 10,
          }
        : undefined,
    );
  }
}