import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AssistantSecretGuard } from './assistant-secret.guard';
import { AssistantTheoryService } from './assistant-theory.service';
import {
  AssistantTheoryLookupDto,
  AssistantTheoryOverviewDto,
} from './dto/assistant-theory.dto';

/** AI worker only — not exposed through the public theory proxy. */
@Controller('internal/assistant/theory')
@UseGuards(AssistantSecretGuard)
export class AssistantTheoryController {
  constructor(private readonly assistantTheory: AssistantTheoryService) {}

  @Post('overview')
  overview(@Body() body: AssistantTheoryOverviewDto) {
    return this.assistantTheory.overview(body);
  }

  @Post('lookup')
  lookup(@Body() body: AssistantTheoryLookupDto) {
    return this.assistantTheory.lookup(body);
  }
}
