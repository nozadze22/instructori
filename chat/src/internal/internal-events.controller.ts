import {
  Body,
  Controller,
  Delete,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  DeleteSystemBroadcastDto,
  ReviseSystemBroadcastDto,
  SeedDirectMessageDto,
  SystemBroadcastDto,
} from '../dto/chat.dto';
import { ChatService } from '../chat.service';
import { SystemInboxService } from '../system-inbox.service';
import { InternalSecretGuard } from './internal-secret.guard';

@Controller('internal/events')
@UseGuards(InternalSecretGuard)
export class InternalEventsController {
  constructor(
    private readonly systemInbox: SystemInboxService,
    private readonly chat: ChatService,
  ) {}

  @Post('system-broadcast')
  systemBroadcast(@Body() dto: SystemBroadcastDto) {
    return this.systemInbox.fanOutFromBroadcast(
      dto.broadcastId,
      dto.title,
      dto.body,
      dto.recipientUserIds,
    );
  }

  @Patch('system-broadcast')
  reviseBroadcast(@Body() dto: ReviseSystemBroadcastDto) {
    return this.systemInbox.reviseBroadcast(
      dto.broadcastId,
      dto.title,
      dto.body,
    );
  }

  @Delete('system-broadcast')
  deleteBroadcast(@Body() dto: DeleteSystemBroadcastDto) {
    return this.systemInbox.deleteBroadcast(dto.broadcastId);
  }

  @Post('seed-direct-message')
  seedDirectMessage(@Body() dto: SeedDirectMessageDto) {
    return this.chat.seedDirectMessage(
      dto.senderId,
      dto.recipientId,
      dto.body,
    );
  }
}
