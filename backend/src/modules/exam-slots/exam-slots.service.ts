import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LicenseClientService } from '../license-client/license-client.service';
import type {
  DeleteExamSlotWatchDto,
  UpsertExamSlotWatchDto,
} from './dto/exam-slots.dto';

@Injectable()
export class ExamSlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly license: LicenseClientService,
  ) {}

  async getAdminStatus() {
    const [status, watchCount] = await Promise.all([
      this.license.getAdminStatus(),
      this.prisma.examSlotWatch.count(),
    ]);
    return { ...status, watchCount };
  }

  startSync() {
    return this.license.startSync();
  }

  async listWatches(userId: string) {
    const [watches, meta] = await Promise.all([
      this.prisma.examSlotWatch.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      this.license.getMeta().catch(() => ({ centers: [] })),
    ]);
    const nameById = new Map(meta.centers.map((center) => [center.id, center.name]));
    return watches.map((watch) => ({
      ...watch,
      center: {
        id: watch.centerId,
        nameKa: nameById.get(watch.centerId) ?? watch.centerId,
      },
    }));
  }

  async upsertWatches(userId: string, dto: UpsertExamSlotWatchDto) {
    const meta = await this.license.getMeta();
    const allowed = new Set(meta.centers.map((center) => center.id));
    if (dto.centerIds.some((id) => !allowed.has(id))) {
      throw new BadRequestException('Unknown exam city');
    }

    await this.prisma.$transaction(
      dto.centerIds.map((centerId) =>
        this.prisma.examSlotWatch.upsert({
          where: {
            userId_centerId_categoryCode: {
              userId,
              centerId,
              categoryCode: dto.categoryCode,
            },
          },
          create: {
            userId,
            centerId,
            categoryCode: dto.categoryCode,
            isFirstAttempt: dto.isFirstAttempt ?? null,
          },
          update: {
            isFirstAttempt: dto.isFirstAttempt ?? null,
          },
        }),
      ),
    );

    return this.listWatches(userId);
  }

  async deleteWatch(userId: string, dto: DeleteExamSlotWatchDto) {
    await this.prisma.examSlotWatch.deleteMany({
      where: {
        userId,
        centerId: dto.centerId,
        categoryCode: dto.categoryCode,
      },
    });
    return this.listWatches(userId);
  }
}