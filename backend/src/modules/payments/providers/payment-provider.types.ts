import type { PaymentOrder, PaymentOrderStatus, PaymentProvider } from '@prisma/client';
import type { AuthUser } from '../../auth/dto/auth-types';

export type PaymentProviderId = 'bog' | 'mock';

export type ProviderCheckoutContext = {
  user: AuthUser;
  appUrl: string;
  apiPublicUrl: string;
  saveCardForSubscription?: boolean;
};

export type ProviderCheckoutOrder = Pick<
  PaymentOrder,
  | 'id'
  | 'amountGel'
  | 'purchasedServiceSlug'
  | 'purchasedServiceName'
  | 'paymentProvider'
  | 'saveCardForSubscription'
>;

export type StartProviderCheckoutResult = {
  redirectUrl: string;
  status: PaymentOrderStatus;
  bogOrderId?: string | null;
  mockCompletionSecret?: string | null;
  /** False when BOG rejected save_card and checkout continued as one-time. */
  saveCardForSubscription?: boolean;
};

export interface PaymentProviderAdapter {
  readonly prismaProvider: PaymentProvider;
  readonly configId: PaymentProviderId;
  isAvailable(context: ProviderCheckoutContext): boolean;
  startCheckout(
    order: ProviderCheckoutOrder,
    context: ProviderCheckoutContext,
  ): Promise<StartProviderCheckoutResult>;
}

export const PAYMENT_PROVIDER_TOKEN = Symbol('PAYMENT_PROVIDER_ADAPTERS');