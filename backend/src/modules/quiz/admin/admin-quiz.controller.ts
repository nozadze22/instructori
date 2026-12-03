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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/auth_guard/auth_guard';
import { RolesGuard } from '../../auth/auth_guard/guard';
import { Roles } from '../../auth/auth_guard/roles.decorator';
import type { UploadedImageFile } from '../../../storage/uploaded-image.type';
import { AdminQuizService } from './admin-quiz.service';
import {
  CreateQuestionDto,
  CreateQuizDto,
  SetCorrectOptionDto,
  UpdateQuestionDto,
  UpdateQuizDto,
} from './dto/admin-quiz.dto';

@Controller('admin/quizzes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminQuizController {
  constructor(private readonly adminQuizService: AdminQuizService) {}

  @Get()
  list() {
    return this.adminQuizService.list();
  }

  @Post()
  create(@Body() dto: CreateQuizDto) {
    return this.adminQuizService.create(dto);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.adminQuizService.getById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateQuizDto) {
    return this.adminQuizService.update(id, dto);
  }

  @Post(':id/publish')
  publish(@Param('id') id: string) {
    return this.adminQuizService.publish(id);
  }

  @Post(':id/archive')
  archive(@Param('id') id: string) {
    return this.adminQuizService.archive(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminQuizService.remove(id);
  }

  @Post(':id/questions')
  addQuestion(@Param('id') id: string, @Body() dto: CreateQuestionDto) {
    return this.adminQuizService.addQuestion(id, dto);
  }

  @Patch(':id/questions/:questionId')
  updateQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.adminQuizService.updateQuestion(id, questionId, dto);
  }

  @Delete(':id/questions/:questionId')
  deleteQuestion(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
  ) {
    return this.adminQuizService.deleteQuestion(id, questionId);
  }

  @Put(':id/questions/:questionId/correct')
  setCorrect(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: SetCorrectOptionDto,
  ) {
    return this.adminQuizService.setCorrectOption(id, questionId, dto.optionId);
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
    return this.adminQuizService.uploadQuestionImage(id, questionId, file);
  }

  @Delete(':id/questions/:questionId/image')
  removeImage(
    @Param('id') id: string,
    @Param('questionId') questionId: string,
  ) {
    return this.adminQuizService.removeQuestionImage(id, questionId);
  }
}
