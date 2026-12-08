import { Injectable } from '@nestjs/common';
import { PaymentOrderStatus, PaymentProvider } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PaymentProviderConfig } from '../payment-provider.config';
import type {
  PaymentProviderAdapter,
  ProviderCheckoutContext,
  ProviderCheckoutOrder,
  StartProviderCheckoutResult,
} from './payment-provider.types';

@Injectable()
export class MockPaymentProvider implements PaymentProviderAdapter {
  readonly prismaProvider = PaymentProvider.MOCK;
  readonly configId = 'mock' as const;

  constructor(private readonly paymentConfig: PaymentProviderConfig) {}

  isAvailable(context: ProviderCheckoutContext): boolean {
    return this.paymentConfig.canUserAccessMockPayment(context.user);
  }

  startCheckout(
    order: ProviderCheckoutOrder,
    context: ProviderCheckoutContext,
  ): Promise<StartProviderCheckoutResult> {
    const mockCompletionSecret = randomUUID();
    const redirectUrl = `${context.apiPublicUrl}/payments/mock/checkout/${encodeURIComponent(order.id)}`;

    return Promise.resolve({
      redirectUrl,
      status: PaymentOrderStatus.AWAITING_PAYMENT,
      mockCompletionSecret,
    });
  }
}