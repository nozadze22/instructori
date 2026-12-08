import { ConfigService } from '@nestjs/config';
import { PaymentProviderConfig } from './payment-provider.config';

function configFrom(values: Record<string, string>): PaymentProviderConfig {
  return new PaymentProviderConfig({
    get: (key: string) => values[key],
  } as ConfigService);
}

describe('PaymentProviderConfig', () => {
  it('defaults to bog provider', () => {
    const cfg = configFrom({});
    expect(cfg.configuredProviderId()).toBe('bog');
  });

  it('selects mock when configured', () => {
    const cfg = configFrom({ PAYMENT_PROVIDER: 'mock' });
    expect(cfg.configuredProviderId()).toBe('mock');
  });

  it('rejects invalid provider on init', () => {
    const cfg = configFrom({ PAYMENT_PROVIDER: 'stripe' });
    expect(() => cfg.onModuleInit()).toThrow(/Invalid PAYMENT_PROVIDER/);
  });

  it('allows mock for instructors in non-production when enabled', () => {
    const cfg = configFrom({
      NODE_ENV: 'development',
      PAYMENT_MOCK_ENABLED: '1',
    });
    expect(
      cfg.canUserAccessMockPayment({
        userId: 'u1',
        role: 'INSTRUCTOR',
        email: 'a@b.c',
        fullName: 'I',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
      }),
    ).toBe(true);
  });

  it('blocks mock in production by default', () => {
    const cfg = configFrom({
      NODE_ENV: 'production',
      PAYMENT_MOCK_ENABLED: '1',
    });
    expect(
      cfg.canUserAccessMockPayment({
        userId: 'u1',
        role: 'INSTRUCTOR',
        email: 'a@b.c',
        fullName: 'I',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
      }),
    ).toBe(false);
  });

  it('rejects mock provider in production without allow flag', () => {
    const cfg = configFrom({
      NODE_ENV: 'production',
      PAYMENT_PROVIDER: 'mock',
      BOG_CALLBACK_PUBLIC_KEY: '-----BEGIN PUBLIC KEY-----\nTEST\n-----END PUBLIC KEY-----',
    });
    expect(() => cfg.onModuleInit()).toThrow(/not permitted in production/);
  });

  it('allows production boot without BOG callback key (callbacks rejected at runtime)', () => {
    const cfg = configFrom({ NODE_ENV: 'production' });
    expect(() => cfg.onModuleInit()).not.toThrow();
    expect(cfg.bogCallbacksVerified()).toBe(false);
  });

  it('allows mock for admin only when production flag set', () => {
    const cfg = configFrom({
      NODE_ENV: 'production',
      PAYMENT_MOCK_ENABLED: '1',
      PAYMENT_MOCK_ALLOW_IN_PRODUCTION: '1',
      PAYMENT_PROVIDER: 'bog',
      BOG_CALLBACK_PUBLIC_KEY: '-----BEGIN PUBLIC KEY-----\nTEST\n-----END PUBLIC KEY-----',
    });
    cfg.onModuleInit();
    expect(
      cfg.canUserAccessMockPayment({
        userId: 'a1',
        role: 'ADMIN',
        email: 'a@b.c',
        fullName: 'A',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
      }),
    ).toBe(true);
    expect(
      cfg.canUserAccessMockPayment({
        userId: 'i1',
        role: 'INSTRUCTOR',
        email: 'i@b.c',
        fullName: 'I',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
      }),
    ).toBe(false);
  });
});