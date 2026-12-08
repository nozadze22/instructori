import { Injectable, Logger } from '@nestjs/common';
import { PaymentOrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  canExpireOrderStatus,
  isOrderExpiredByTime,
} from './payment-order-lifecycle.util';

@Injectable()
export class PaymentOrderExpirationService {
  private readonly logger = new Logger(PaymentOrderExpirationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async expireDueOrders(at: Date = new Date()): Promise<number> {
    const candidates = await this.prisma.paymentOrder.findMany({
      where: {
        status: {
          in: [
            PaymentOrderStatus.PENDING,
            PaymentOrderStatus.AWAITING_PAYMENT,
          ],
        },
        expiresAt: { lte: at, not: null },
      },
      select: { id: true },
      take: 100,
      orderBy: { expiresAt: 'asc' },
    });

    let expiredCount = 0;
    for (const row of candidates) {
      if (await this.expireOrderIfDue(row.id, at)) {
        expiredCount += 1;
      }
    }
    return expiredCount;
  }

  async expireOrderIfDue(orderId: string, at: Date = new Date()): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT id FROM "PaymentOrder" WHERE id = ${orderId} FOR UPDATE`,
      );

      const order = await tx.paymentOrder.findUnique({ where: { id: orderId } });
      if (!order) {
        return false;
      }

      if (order.entitlementId || order.status === PaymentOrderStatus.PAID) {
        return false;
      }

      if (!canExpireOrderStatus(order.status)) {
        return false;
      }

      if (!isOrderExpiredByTime(order.expiresAt, at)) {
        return false;
      }

      await tx.paymentOrder.update({
        where: { id: orderId },
        data: {
          status: PaymentOrderStatus.EXPIRED,
          failureReason: order.failureReason ?? 'checkout session expired',
        },
      });

      this.logger.debug(`Expired payment order ${orderId}`);
      return true;
    });
  }
}