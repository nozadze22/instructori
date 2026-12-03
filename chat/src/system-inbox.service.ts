import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { ChatRealtimeService } from './chat-realtime.service';

const FANOUT_BATCH = 250;

@Injectable()
export class SystemInboxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: ChatRealtimeService,
  ) {}

  async fanOutFromBroadcast(
    broadcastId: string,
    title: string,
    body: string,
    recipientUserIds: string[],
  ) {
    for (let offset = 0; offset < recipientUserIds.length; offset += FANOUT_BATCH) {
      const batch = recipientUserIds.slice(offset, offset + FANOUT_BATCH);
      await this.prisma.systemInboxMessage.createMany({
        data: batch.map((userId) => ({
          userId,
          broadcastId,
          title,
          body,
        })),
      });
      for (const userId of batch) {
        this.realtime.emitSystemInbox(userId);
      }
    }

    return { recipientCount: recipientUserIds.length };
  }

  async reviseBroadcast(broadcastId: string, title: string, body: string) {
    const updated = await this.prisma.systemInboxMessage.updateMany({
      where: { broadcastId },
      data: { title, body },
    });

    const userIds = await this.prisma.systemInboxMessage.findMany({
      where: { broadcastId },
      select: { userId: true },
      distinct: ['userId'],
    });
    for (const row of userIds) {
      this.realtime.emitSystemInbox(row.userId);
    }

    return { updatedCount: updated.count };
  }

  async deleteBroadcast(broadcastId: string) {
    const userIds = await this.prisma.systemInboxMessage.findMany({
      where: { broadcastId },
      select: { userId: true },
      distinct: ['userId'],
    });
    const deleted = await this.prisma.systemInboxMessage.deleteMany({
      where: { broadcastId },
    });
    for (const row of userIds) {
      this.realtime.emitSystemInbox(row.userId);
    }
    return { deletedCount: deleted.count };
  }
}
