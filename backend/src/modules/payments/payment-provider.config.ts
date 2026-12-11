import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthUser } from '../auth/dto/auth-types';
import type { PaymentProviderId } from './providers/payment-provider.types';

const VALID_PROVIDERS: PaymentProviderId[] = ['bog', 'mock'];

@Injectable()
export class PaymentProviderConfig implements OnModuleInit {
  private readonly logger = new Logger(PaymentProviderConfig.name);

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const raw = this.config.get<string>('PAYMENT_PROVIDER')?.trim().toLowerCase();
    if (raw && !VALID_PROVIDERS.includes(raw as PaymentProviderId)) {
      throw new Error(
        `Invalid PAYMENT_PROVIDER="${raw}". Allowed: ${VALID_PROVIDERS.join(', ')}`,
      );
    }

    if (
      this.isProduction() &&
      this.configuredProviderId() === 'mock' &&
      !this.isMockAllowedInProduction()
    ) {
      throw new Error(
        'PAYMENT_PROVIDER=mock is not permitted in production without PAYMENT_MOCK_ALLOW_IN_PRODUCTION=1',
      );
    }

    if (this.isProduction() && !this.bogCallbackPublicKey()) {
      this.logger.warn(
        'BOG_CALLBACK_PUBLIC_KEY is unset — API will start, but BOG payment callbacks are rejected until configured',
      );
    }
  }

  bogCallbacksVerified(): boolean {
    return Boolean(this.bogCallbackPublicKey());
  }

  bogCallbackPublicKey(): string | undefined {
    return this.config.get<string>('BOG_CALLBACK_PUBLIC_KEY')?.trim() || undefined;
  }

  configuredProviderId(): PaymentProviderId {
    const raw = this.config.get<string>('PAYMENT_PROVIDER')?.trim().toLowerCase();
    if (raw === 'mock' || raw === 'bog') {
      return raw;
    }
    return 'bog';
  }

  orderTtlMinutes(): number {
    const raw = this.config.get<string>('PAYMENT_ORDER_TTL_MINUTES')?.trim();
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
    return 15;
  }

  isProduction(): boolean {
    return this.config.get<string>('NODE_ENV')?.trim() === 'production';
  }

  isMockFeatureEnabled(): boolean {
    return this.config.get<string>('PAYMENT_MOCK_ENABLED')?.trim() === '1';
  }

  isMockAllowedInProduction(): boolean {
    return (
      this.config.get<string>('PAYMENT_MOCK_ALLOW_IN_PRODUCTION')?.trim() ===
      '1'
    );
  }

  /**
   * Mock checkout/completion is disabled in production unless explicitly
   * allowed — and then only for ADMIN users (not ordinary instructors).
   */
  canUserAccessMockPayment(user: AuthUser): boolean {
    if (!this.isMockFeatureEnabled()) {
      return false;
    }
    if (!this.isProduction()) {
      return true;
    }
    if (!this.isMockAllowedInProduction()) {
      return false;
    }
    return user.role === 'ADMIN';
  }

  ensureMockAccessible(user: AuthUser): void {
    if (!this.canUserAccessMockPayment(user)) {
      throw new Error('Mock payment is not available');
    }
  }

  /** Auto-renew via BOG save_card=subscription + offline /subscribe. Default on. */
  subscriptionsEnabled(): boolean {
    const raw = this.config.get<string>('PAYMENT_SUBSCRIPTIONS_ENABLED')?.trim();
    if (raw === '0' || raw === 'false') return false;
    return true;
  }

  renewalReminderDays(): number {
    const raw = this.config.get<string>('PAYMENT_RENEWAL_REMINDER_DAYS')?.trim();
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isInteger(parsed) && parsed >= 0) return parsed;
    return 3;
  }
}