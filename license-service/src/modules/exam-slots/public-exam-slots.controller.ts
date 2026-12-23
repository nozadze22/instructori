import { Controller, Get, Query } from '@nestjs/common';
import { PublicExamSlotsQueryDto } from './dto/exam-slots.dto';
import { ExamSlotsService } from './exam-slots.service';

@Controller('public/exam-slots')
export class PublicExamSlotsController {
  constructor(private readonly examSlots: ExamSlotsService) {}

  @Get('meta')
  meta() {
    return this.examSlots.getMeta();
  }

  @Get('summary')
  summary(@Query() query: PublicExamSlotsQueryDto) {
    return this.examSlots.getSummary(query);
  }

  @Get()
  list(@Query() query: PublicExamSlotsQueryDto) {
    return this.examSlots.listSlots(query);
  }
}