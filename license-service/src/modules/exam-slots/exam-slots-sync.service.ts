import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PRACTICAL_EXAM_CATEGORIES } from './exam-slots.defaults';
import {
  parseSaBookingDate,
  parseSaTimeFrameName,
  toSaExamDateIso,
} from './exam-slot-parse';
import { ExamSlotsService } from './exam-slots.service';
import { SaExamBookingClient } from './sa-exam-booking.client';

const REQUEST_GAP_MS = 120;
const ATTEMPTS: Array<0 | 1> = [0, 1];

@Injectable()
export class ExamSlotsSyncService {
  private readonly logger = new Logger(ExamSlotsSyncService.name);
  private running = false;

  isRunning() {
    return this.running;
  }

  async syncedWithin(maxAgeMs: number) {
    const state = await this.prisma.examSlotSyncState.findUnique({
      where: { id: 'default' },
      select: { lastFinishedAt: true, lastSuccessAt: true },
    });
    const stamps = [state?.lastFinishedAt, state?.lastSuccessAt]
      .filter((value): value is Date => value instanceof Date)
      .map((value) => value.getTime());
    if (!stamps.length) return false;
    return Date.now() - Math.max(...stamps) < maxAgeMs;
  }

  startFullSync() {
    if (this.running) {
      return { started: false, alreadyRunning: true };
    }
    void this.syncAll().catch((error: unknown) => {
      this.logger.warn(
        `Manual exam slot sync failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
    return {
      started: this.running,
      alreadyRunning: !this.running,
    };
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly sa: SaExamBookingClient,
    private readonly examSlots: ExamSlotsService,
  ) {}

  async syncAll() {
    if (this.running) {
      return { skipped: true, reason: 'already-running' };
    }
    this.running = true;
    const startedAt = new Date();
    await this.examSlots.ensureDefaults();
    await this.prisma.examSlotSyncState.update({
      where: { id: 'default' },
      data: { lastStartedAt: startedAt, lastError: null },
    });

    let comboOk = 0;
    let comboFail = 0;

    try {
      const centers = await this.prisma.examBookingCenter.findMany({
        where: { isActive: true },
      });

      for (const category of PRACTICAL_EXAM_CATEGORIES) {
        for (const isFirstAttempt of ATTEMPTS) {
          let saCenters: number[] = [];
          try {
            const remote = await this.sa.listCenters(
              category.code,
              isFirstAttempt,
            );
            saCenters = remote.map((item) => item.serviceCenterId);
            await this.sleep(REQUEST_GAP_MS);
          } catch (error) {
            comboFail += 1;
            this.logger.warn(
              `Center list failed for category ${category.code}: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
            continue;
          }

          for (const center of centers) {
            if (!saCenters.includes(center.saCenterId)) {
              continue;
            }
            try {
              await this.syncCombo({
                centerId: center.id,
                saCenterId: center.saCenterId,
                categoryCode: category.code,
                isFirstAttempt,
              });
              comboOk += 1;
              await this.prisma.examSlotSyncState.update({
                where: { id: 'default' },
                data: { lastSuccessAt: new Date(), lastError: null },
              });
            } catch (error) {
              comboFail += 1;
              this.logger.warn(
                `Slot sync failed ${center.id}/${category.code}/${isFirstAttempt}: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              );
            }
          }
        }
      }

      const finishedAt = new Date();
      const success = comboOk > 0;
      await this.prisma.examSlotSyncState.update({
        where: { id: 'default' },
        data: {
          lastFinishedAt: finishedAt,
          lastSuccessAt: success ? finishedAt : undefined,
          lastError: success
            ? comboFail
              ? `${comboFail} combinations failed`
              : null
            : 'No slot combinations synced',
          baselineReady: success ? true : undefined,
        },
      });

      this.logger.log(
        `Exam slot sync finished ok=${comboOk} fail=${comboFail}`,
      );
      return { skipped: false, comboOk, comboFail };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.examSlotSyncState.update({
        where: { id: 'default' },
        data: { lastFinishedAt: new Date(), lastError: message },
      });
      throw error;
    } finally {
      this.running = false;
    }
  }

  private async syncCombo(input: {
    centerId: string;
    saCenterId: number;
    categoryCode: number;
    isFirstAttempt: 0 | 1;
  }) {
    const dates = await this.sa.listDates(
      input.categoryCode,
      input.saCenterId,
      input.isFirstAttempt,
    );
    await this.sleep(REQUEST_GAP_MS);

    const nextRows: Array<{
      timeFrameId: number;
      examDate: Date;
      timeLabel: string;
      priceGel: number | null;
    }> = [];

    for (const dateRow of dates) {
      if (dateRow.bookingDateStatus !== 1) continue;
      const examDate = parseSaBookingDate(dateRow.bookingDate);
      if (!examDate) continue;
      const frames = await this.sa.listDateFrames(
        input.categoryCode,
        input.saCenterId,
        toSaExamDateIso(examDate),
        input.isFirstAttempt,
      );
      await this.sleep(REQUEST_GAP_MS);
      for (const frame of frames) {
        const parsed = parseSaTimeFrameName(frame.timeFrameName);
        nextRows.push({
          timeFrameId: frame.timeFrameId,
          examDate,
          timeLabel: parsed.timeLabel,
          priceGel: parsed.priceGel,
        });
      }
    }

    const fetchedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.examSlotSnapshot.deleteMany({
        where: {
          centerId: input.centerId,
          categoryCode: input.categoryCode,
          isFirstAttempt: input.isFirstAttempt === 1,
        },
      }),
      ...(nextRows.length
        ? [
            this.prisma.examSlotSnapshot.createMany({
              data: nextRows.map((row) => ({
                centerId: input.centerId,
                categoryCode: input.categoryCode,
                isFirstAttempt: input.isFirstAttempt === 1,
                examDate: row.examDate,
                timeFrameId: row.timeFrameId,
                timeLabel: row.timeLabel,
                priceGel: row.priceGel,
                fetchedAt,
              })),
            }),
          ]
        : []),
    ]);
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}