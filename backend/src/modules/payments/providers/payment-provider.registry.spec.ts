import { ServiceUnavailableException } from '@nestjs/common';
import { PaymentProviderConfig } from '../payment-provider.config';
import { BogPaymentProvider } from './bog-payment.provider';
import { MockPaymentProvider } from './mock-payment.provider';
import { PaymentProviderRegistry } from './payment-provider.registry';

describe('PaymentProviderRegistry', () => {
  const user = {
    userId: 'u1',
    role: 'INSTRUCTOR' as const,
    email: 'i@b.c',
    fullName: 'I',
    accessStatus: 'ACTIVE' as const,
    accessSource: 'ADMIN' as const,
  };

  it('resolves bog when configured and available', () => {
    const config = {
      configuredProviderId: () => 'bog' as const,
    } as PaymentProviderConfig;
    const bog = {
      configId: 'bog',
      isAvailable: () => true,
    } as BogPaymentProvider;
    const mock = {
      configId: 'mock',
      isAvailable: () => true,
    } as MockPaymentProvider;

    const registry = new PaymentProviderRegistry(config, bog, mock);
    expect(
      registry.resolveConfigured({
        user,
        appUrl: 'http://app',
        apiPublicUrl: 'http://api',
      }).configId,
    ).toBe('bog');
  });

  it('throws when mock selected but unavailable', () => {
    const config = {
      configuredProviderId: () => 'mock' as const,
    } as PaymentProviderConfig;
    const bog = { isAvailable: () => true } as BogPaymentProvider;
    const mock = { isAvailable: () => false } as MockPaymentProvider;

    const registry = new PaymentProviderRegistry(config, bog, mock);
    expect(() =>
      registry.resolveConfigured({
        user,
        appUrl: 'http://app',
        apiPublicUrl: 'http://api',
      }),
    ).toThrow(ServiceUnavailableException);
  });
});