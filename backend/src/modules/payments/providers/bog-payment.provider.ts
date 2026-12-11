import { Injectable } from '@nestjs/common';
import { PaymentOrderStatus, PaymentProvider } from '@prisma/client';
import { BogPaymentsClient } from '../bog/bog-payments.client';
import type {
  PaymentProviderAdapter,
  ProviderCheckoutContext,
  ProviderCheckoutOrder,
  StartProviderCheckoutResult,
} from './payment-provider.types';

@Injectable()
export class BogPaymentProvider implements PaymentProviderAdapter {
  readonly prismaProvider = PaymentProvider.BOG;
  readonly configId = 'bog' as const;

  constructor(private readonly bog: BogPaymentsClient) {}

  isAvailable(context: ProviderCheckoutContext): boolean {
    void context;
    return this.bog.isConfigured();
  }

  async startCheckout(
    order: ProviderCheckoutOrder,
    context: ProviderCheckoutContext,
  ): Promise<StartProviderCheckoutResult> {
    const slug = order.purchasedServiceSlug?.trim();
    const name = order.purchasedServiceName?.trim();
    if (!slug || !name) {
      throw new Error('Order is missing purchase snapshot for BOG checkout');
    }

    const saveCard =
      order.saveCardForSubscription || context.saveCardForSubscription
        ? ('subscription' as const)
        : undefined;

    const bog = await this.bog.createOrder({
      externalOrderId: order.id,
      amountGel: order.amountGel,
      productId: slug,
      productName: name,
      callbackUrl: `${context.apiPublicUrl}/payments/bog/callback`,
      successUrl: `${context.appUrl}/payment/success?orderId=${encodeURIComponent(order.id)}`,
      failUrl: `${context.appUrl}/payment/fail?orderId=${encodeURIComponent(order.id)}`,
      saveCard,
    });

    if (saveCard) {
      await this.bog.registerCardForRecurring(bog.bogOrderId);
    }

    return {
      redirectUrl: bog.redirectUrl,
      status: PaymentOrderStatus.AWAITING_PAYMENT,
      bogOrderId: bog.bogOrderId,
    };
  }
}