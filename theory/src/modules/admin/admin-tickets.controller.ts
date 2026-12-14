import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { TicketCategory } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import type { UploadedImageFile } from '../../storage/uploaded-image.type';
import { parseLicenseCategory } from '../shared/theory-config';
import { AdminTicketsService } from './admin-tickets.service';
import {
  CreateQuestionDto,
  CreateTicketDto,
  SetCorrectOptionDto,
  UpdateQuestionDto,
  UpdateTicketDto,
} from './dto/admin-ticket.dto';

@Controller('admin/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminTicketsController {
  constructor(private readonly adminTicketsService: AdminTicketsService) {}

  @Get()
  list(
    @Query('license') license?: string,
    @Query('category') category?: string,
  ) {
    return this.adminTicketsService.list({
      licenseCategory: license
        ? parseLicenseCategory(license)
        : undefined,
      category:
        category === 'PRACTICE_QUIZ'
          ? TicketCategory.PRACTICE_QUIZ
          : category === 'THEORY'
            ? TicketCategory.THEORY
            : undefined,
    });
  }

  @Post()
  create(@Body() dto: CreateTicketDto) {
    return this.adminTicketsService.create(dto);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.adminTicketsService.getById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.adminTicketsService.update(id, dto);
  }

  @Post(':id/publish')
  publish(@Param('id') id: string) {
    return this.adminTicketsService.publish(id);
  }

  @Post(':id/archive')
  archive(@Param('id') id: string) {
    return this.adminTicketsService.archive(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminTicketsService.remove(id);
  }

  @Post(':id/questions')
  addQuestion(@Param('id') id: string, @Body() dto: CreateQuestionDto) {
    return this.adminTicketsService.addQuestion(id, dto);
  }

  @Patch(':id/questions/:questionId')
  updateQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.adminTicketsService.updateQuestion(id, questionId, dto);
  }

  @Delete(':id/questions/:questionId')
  deleteQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
  ) {
    return this.adminTicketsService.deleteQuestion(id, questionId);
  }

  @Put(':id/questions/:questionId/correct')
  setCorrect(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: SetCorrectOptionDto,
  ) {
    return this.adminTicketsService.setCorrectOption(
      id,
      questionId,
      dto.optionId,
    );
  }

  @Post(':id/questions/:questionId/image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadImage(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @UploadedFile() file: UploadedImageFile,
  ) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }
    return this.adminTicketsService.uploadQuestionImage(id, questionId, file);
  }

  @Delete(':id/questions/:questionId/image')
  removeImage(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
  ) {
    return this.adminTicketsService.removeQuestionImage(id, questionId);
  }
}