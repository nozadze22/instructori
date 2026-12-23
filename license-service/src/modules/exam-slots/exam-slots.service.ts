import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DEFAULT_EXAM_BOOKING_CENTERS,
  centerIdsForCategory,
  findPracticalCategory,
  nextExamSlotSyncAt,
  OFFICIAL_PRACTICAL_BOOKING_URL,
  PRACTICAL_EXAM_CATEGORIES,
} from './exam-slots.defaults';
import type { PublicExamSlotsQueryDto } from './dto/exam-slots.dto';

@Injectable()
export class ExamSlotsService implements OnModuleInit {
  private readonly logger = new Logger(ExamSlotsService.name);

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    void this.ensureDefaults().catch((error: unknown) => {
      this.logger.error(
        `Exam booking center defaults failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
  }

  async ensureDefaults() {
    for (const def of DEFAULT_EXAM_BOOKING_CENTERS) {
      await this.prisma.examBookingCenter.upsert({
        where: { id: def.id },
        create: {
          id: def.id,
          saCenterId: def.saCenterId,
          nameKa: def.nameKa,
          examRegionId: def.examRegionId,
          isActive: true,
        },
        update: {
          saCenterId: def.saCenterId,
          nameKa: def.nameKa,
          examRegionId: def.examRegionId,
        },
      });
    }

    await this.prisma.examSlotSyncState.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });
  }

  async getMeta() {
    await this.ensureDefaults();
    const [centers, sync] = await Promise.all([
      this.prisma.examBookingCenter.findMany({
        where: { isActive: true },
        orderBy: { nameKa: 'asc' },
      }),
      this.prisma.examSlotSyncState.findUnique({ where: { id: 'default' } }),
    ]);

    return {
      bookingUrl: OFFICIAL_PRACTICAL_BOOKING_URL,
      lastSuccessAt: sync?.lastSuccessAt?.toISOString() ?? null,
      lastError: sync?.lastError ?? null,
      categories: PRACTICAL_EXAM_CATEGORIES,
      centers: centers.map((center) => ({
        id: center.id,
        name: center.nameKa,
        saCenterId: center.saCenterId,
      })),
    };
  }

  async getAdminStatus(running: boolean) {
    await this.ensureDefaults();
    const [centers, sync, slotCount, grouped] = await Promise.all([
      this.prisma.examBookingCenter.findMany({
        where: { isActive: true },
        orderBy: { nameKa: 'asc' },
      }),
      this.prisma.examSlotSyncState.findUnique({ where: { id: 'default' } }),
      this.prisma.examSlotSnapshot.count(),
      this.prisma.examSlotSnapshot.groupBy({
        by: ['categoryCode', 'isFirstAttempt'],
        _count: { _all: true },
      }),
    ]);

    const countByCategory = new Map<
      number,
      { firstAttempt: number; repeatAttempt: number }
    >();
    for (const row of grouped) {
      const current = countByCategory.get(row.categoryCode) ?? {
        firstAttempt: 0,
        repeatAttempt: 0,
      };
      if (row.isFirstAttempt) current.firstAttempt = row._count._all;
      else current.repeatAttempt = row._count._all;
      countByCategory.set(row.categoryCode, current);
    }

    const interrupted =
      !running &&
      Boolean(sync?.lastStartedAt) &&
      (!sync?.lastFinishedAt ||
        (sync.lastStartedAt != null &&
          sync.lastFinishedAt != null &&
          sync.lastStartedAt > sync.lastFinishedAt));

    return {
      running,
      interrupted,
      bookingUrl: OFFICIAL_PRACTICAL_BOOKING_URL,
      lastStartedAt: sync?.lastStartedAt?.toISOString() ?? null,
      lastFinishedAt: sync?.lastFinishedAt?.toISOString() ?? null,
      lastSuccessAt: sync?.lastSuccessAt?.toISOString() ?? null,
      nextSyncAt: nextExamSlotSyncAt().toISOString(),
      lastError: sync?.lastError ?? null,
      baselineReady: Boolean(sync?.baselineReady),
      slotCount,
      centerCount: centers.length,
      categories: PRACTICAL_EXAM_CATEGORIES.map((category) => {
        const counts = countByCategory.get(category.code) ?? {
          firstAttempt: 0,
          repeatAttempt: 0,
        };
        return {
          code: category.code,
          nameKa: category.nameKa,
          firstAttemptSlots: counts.firstAttempt,
          repeatAttemptSlots: counts.repeatAttempt,
          slotCount: counts.firstAttempt + counts.repeatAttempt,
        };
      }),
    };
  }

  async getSummary(query: PublicExamSlotsQueryDto) {
    await this.ensureDefaults();
    const categoryCode = query.categoryCode ?? 3;
    const isFirstAttempt = query.isFirstAttempt ?? false;
    const kind = query.kind ?? 'all';
    const centers = await this.prisma.examBookingCenter.findMany({
      where: { isActive: true },
      orderBy: { nameKa: 'asc' },
    });

    const grouped = await this.prisma.examSlotSnapshot.groupBy({
      by: ['centerId'],
      where: {
        categoryCode,
        isFirstAttempt,
        center: { isActive: true },
        ...priceWhere(kind),
      },
      _count: { _all: true },
    });
    const countByCenter = new Map(
      grouped.map((row) => [row.centerId, row._count._all]),
    );

    const sync = await this.prisma.examSlotSyncState.findUnique({
      where: { id: 'default' },
    });

    return {
      categoryCode,
      isFirstAttempt,
      kind,
      lastSuccessAt: sync?.lastSuccessAt?.toISOString() ?? null,
      bookingUrl: OFFICIAL_PRACTICAL_BOOKING_URL,
      cities: centers.map((center) => ({
        id: center.id,
        name: center.nameKa,
        slotCount: countByCenter.get(center.id) ?? 0,
      })),
    };
  }

  async listSlots(query: PublicExamSlotsQueryDto) {
    await this.ensureDefaults();
    const categoryCode = query.categoryCode ?? 3;
    const isFirstAttempt = query.isFirstAttempt ?? false;
    const kind = query.kind ?? 'all';
    const category = findPracticalCategory(categoryCode);
    if (!category) {
      throw new BadRequestException('Unknown category');
    }

    const allowedCenterIds = centerIdsForCategory(categoryCode);
    if (query.city) {
      const center = await this.prisma.examBookingCenter.findFirst({
        where: { id: query.city, isActive: true },
        select: { id: true },
      });
      if (!center) {
        throw new BadRequestException('Unknown exam city');
      }
    }

    const where = {
      categoryCode,
      isFirstAttempt,
      centerId: query.city ?? { in: allowedCenterIds },
      center: { isActive: true },
      ...priceWhere(kind),
    };
    const page = query.page ?? 1;
    const perPage = query.perPage ?? 5;

    const dateGroups = await this.prisma.examSlotSnapshot.groupBy({
      by: ['examDate'],
      where,
      orderBy: { examDate: 'asc' },
      _count: { _all: true },
    });
    const totalDates = dateGroups.length;
    const slotCount = dateGroups.reduce((sum, row) => sum + row._count._all, 0);
    const totalPages = totalDates === 0 ? 0 : Math.ceil(totalDates / perPage);
    const pageDates = dateGroups
      .slice((page - 1) * perPage, page * perPage)
      .map((row) => row.examDate);

    const slots = pageDates.length
      ? await this.prisma.examSlotSnapshot.findMany({
          where: {
            ...where,
            examDate: { in: pageDates },
          },
          include: { center: true },
          orderBy: [{ examDate: 'asc' }, { timeLabel: 'asc' }],
        })
      : [];

    const dates = new Map<
      string,
      {
        date: string;
        slots: Array<{
          id: string;
          time: string;
          priceGel: number | null;
          cityId: string;
          cityName: string;
        }>;
      }
    >();

    for (const slot of slots) {
      const date = slot.examDate.toISOString().slice(0, 10);
      const bucket = dates.get(date) ?? { date, slots: [] };
      bucket.slots.push({
        id: slot.id,
        time: slot.timeLabel,
        priceGel: slot.priceGel,
        cityId: slot.centerId,
        cityName: slot.center.nameKa,
      });
      dates.set(date, bucket);
    }

    const sync = await this.prisma.examSlotSyncState.findUnique({
      where: { id: 'default' },
    });

    return {
      category,
      isFirstAttempt,
      kind,
      city: query.city ?? null,
      lastSuccessAt: sync?.lastSuccessAt?.toISOString() ?? null,
      bookingUrl: OFFICIAL_PRACTICAL_BOOKING_URL,
      dates: [...dates.values()],
      slotCount,
      page,
      perPage,
      totalDates,
      totalPages,
      hasMore: page < totalPages,
    };
  }
}

function priceWhere(kind: 'all' | 'scheduled' | 'unscheduled') {
  if (kind === 'scheduled') return { priceGel: null };
  if (kind === 'unscheduled') return { priceGel: { not: null } };
  return {};
}