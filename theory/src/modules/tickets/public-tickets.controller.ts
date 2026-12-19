import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TicketCategory } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { listPublicLicenseCategories } from '../shared/license-categories';
import { parseLicenseCategory } from '../shared/theory-config';
import { TheoryBankService } from './theory-bank.service';
import { TicketsService } from './tickets.service';

/** სწავლის კონტენტი — უფასო, ავტორიზაციის გარეშე. */
@Controller('public')
export class PublicTicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly theoryBank: TheoryBankService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Get('license-categories')
  listLicenseCategories() {
    return listPublicLicenseCategories(this.prisma, this.config);
  }

  @Get('theory-bank/summary')
  theoryBankSummary(@Query('license') license?: string) {
    return this.theoryBank.summary(parseLicenseCategory(license));
  }

  @Get('theory-bank/topics')
  theoryBankTopics(@Query('license') license?: string) {
    return this.theoryBank.topics(parseLicenseCategory(license));
  }

  @Get('theory-bank/questions')
  theoryBankQuestions(
    @Query('license') license?: string,
    @Query('page') page?: string,
    @Query('perPage') perPage?: string,
    @Query('ticket') ticket?: string,
    @Query('sourceId') sourceId?: string,
    @Query('random') random?: string,
  ) {
    const ticketNumber =
      ticket != null && ticket !== '' ? Number(ticket) : undefined;
    return this.theoryBank.listQuestions(parseLicenseCategory(license), {
      page: page ? Number(page) : undefined,
      perPage: perPage ? Number(perPage) : undefined,
      ticketNumber: Number.isFinite(ticketNumber) ? ticketNumber : undefined,
      sourceId,
      random: random === '1' || random === 'true',
    });
  }

  @Get('theory-bank/questions/lookup')
  theoryBankLookup(
    @Query('license') license?: string,
    @Query('sourceId') sourceId?: string,
  ) {
    if (!sourceId?.trim()) {
      return { item: null };
    }
    return this.theoryBank
      .getQuestionBySourceId(parseLicenseCategory(license), sourceId)
      .then((item) => ({ item }));
  }

  /** თეორიის ბილეთები (`/theory`). */
  @Get('tickets')
  listTheoryTickets(
    @Query('license') license?: string,
    @Query('page') page?: string,
    @Query('perPage') perPage?: string,
    @Query('q') q?: string,
  ) {
    const parsedPage = page ? Number(page) : undefined;
    const parsedPerPage = perPage ? Number(perPage) : undefined;
    if (parsedPage != null || parsedPerPage != null || q?.trim()) {
      return this.ticketsService.listPublishedPage(
        TicketCategory.THEORY,
        parseLicenseCategory(license),
        Number.isFinite(parsedPage) ? parsedPage : 1,
        Number.isFinite(parsedPerPage) ? parsedPerPage : 10,
        q,
      );
    }
    return this.ticketsService.listPublished(
      TicketCategory.THEORY,
      parseLicenseCategory(license),
    );
  }

  @Get('tickets/:number')
  getTheoryTicket(
    @Param('number', ParseIntPipe) number: number,
    @Query('license') license?: string,
  ) {
    return this.ticketsService.getPublishedByNumber(
      number,
      TicketCategory.THEORY,
      parseLicenseCategory(license),
    );
  }

  /** სარჩევის პრაქტიკული ქვიზი — ცალკე თეორიის ბილეთებისგან. */
  @Get('practice-quizzes')
  listPracticeQuizzes() {
    return this.ticketsService.listPublished(TicketCategory.PRACTICE_QUIZ);
  }

  @Get('practice-quizzes/:number')
  getPracticeQuiz(@Param('number', ParseIntPipe) number: number) {
    return this.ticketsService.getPublishedByNumber(
      number,
      TicketCategory.PRACTICE_QUIZ,
    );
  }
}
