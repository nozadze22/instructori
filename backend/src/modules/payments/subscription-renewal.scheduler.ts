import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SubscriptionService } from './subscription.service';

@Injectable()
export class SubscriptionRenewalScheduler {
  private readonly logger = new Logger(SubscriptionRenewalScheduler.name);

  constructor(private readonly subscriptions: SubscriptionService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async runRenewals(): Promise<void> {
    try {
      const result = await this.subscriptions.processDueRenewals();
      if (result.charged > 0 || result.reminded > 0) {
        this.logger.log(
          `Subscription sweep: charged=${result.charged} reminded=${result.reminded}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Subscription renewal sweep failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}