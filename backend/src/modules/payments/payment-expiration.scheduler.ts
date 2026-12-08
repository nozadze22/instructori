import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';

@Injectable()
export class PaymentExpirationScheduler {
  private readonly logger = new Logger(PaymentExpirationScheduler.name);

  constructor(private readonly expiration: PaymentOrderExpirationService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async expireStaleOrders(): Promise<void> {
    try {
      const count = await this.expiration.expireDueOrders();
      if (count > 0) {
        this.logger.log(`Expired ${count} payment order(s)`);
      }
    } catch (error) {
      this.logger.warn(
        `Payment expiration sweep failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}