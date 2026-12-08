import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PaymentProviderConfig } from '../payment-provider.config';
import { BogPaymentProvider } from './bog-payment.provider';
import { MockPaymentProvider } from './mock-payment.provider';
import type {
  PaymentProviderAdapter,
  ProviderCheckoutContext,
} from './payment-provider.types';

@Injectable()
export class PaymentProviderRegistry {
  constructor(
    private readonly config: PaymentProviderConfig,
    private readonly bog: BogPaymentProvider,
    private readonly mock: MockPaymentProvider,
  ) {}

  resolveConfigured(context: ProviderCheckoutContext): PaymentProviderAdapter {
    const id = this.config.configuredProviderId();
    const provider = this.byConfigId(id);

    if (!provider.isAvailable(context)) {
      if (id === 'mock') {
        throw new ServiceUnavailableException(
          'Mock payment is not enabled or not permitted for this account',
        );
      }
      throw new ServiceUnavailableException(
        'Online payment is not configured yet',
      );
    }

    return provider;
  }

  byConfigId(id: 'bog' | 'mock'): PaymentProviderAdapter {
    return id === 'mock' ? this.mock : this.bog;
  }
}