import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { EXAM_SLOT_SYNC_INTERVAL_MS } from './exam-slots.defaults';
import { ExamSlotsSyncService } from './exam-slots-sync.service';

@Injectable()
export class ExamSlotsScheduler implements OnModuleInit {
  private readonly logger = new Logger(ExamSlotsScheduler.name);

  constructor(
    private readonly sync: ExamSlotsSyncService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    this.logger.log('Exam slot scheduler ready');
    setTimeout(() => {
      void this.runStartup();
    }, 5_000);
  }

  @Cron('0 */20 * * * *')
  async run(): Promise<void> {
    if (this.disabled()) {
      this.logger.log('Exam slot sync disabled');
      return;
    }
    await this.start('scheduled');
  }

  private async runStartup(): Promise<void> {
    if (this.disabled()) {
      this.logger.log('Exam slot sync disabled');
      return;
    }
    if (await this.sync.syncedWithin(EXAM_SLOT_SYNC_INTERVAL_MS)) {
      this.logger.log('Exam slot sync skipped, last sync is within 20 minutes');
      return;
    }
    await this.start('startup');
  }

  private disabled() {
    return this.config.get<string>('EXAM_SLOTS_SYNC_ENABLED')?.trim() === '0';
  }

  private async start(reason: 'scheduled' | 'startup') {
    this.logger.log(`Exam slot sync started (${reason})`);
    try {
      const result = await this.sync.syncAll();
      this.logger.log(`Exam slot sync result ${JSON.stringify(result)}`);
    } catch (error) {
      this.logger.warn(
        `Exam slot cron failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}