import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PlatformServicesModule } from '../platform-services/platform-services.module';
import { BogPaymentsClient } from './bog/bog-payments.client';
import { BogWebhookController } from './bog-webhook.controller';
import { MockPaymentsController } from './mock-payments.controller';
import { PaymentExpirationScheduler } from './payment-expiration.scheduler';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import { PaymentProviderConfig } from './payment-provider.config';
import { BogPaymentProvider } from './providers/bog-payment.provider';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { SubscriptionRenewalScheduler } from './subscription-renewal.scheduler';
import { SubscriptionService } from './subscription.service';

@Module({
  imports: [PlatformServicesModule, ScheduleModule.forRoot()],
  controllers: [
    PaymentsController,
    BogWebhookController,
    MockPaymentsController,
  ],
  providers: [
    PaymentsService,
    SubscriptionService,
    BogPaymentsClient,
    PaymentProviderConfig,
    BogPaymentProvider,
    MockPaymentProvider,
    PaymentProviderRegistry,
    PaymentOrderExpirationService,
    PaymentExpirationScheduler,
    SubscriptionRenewalScheduler,
  ],
  exports: [PaymentsService, PaymentOrderExpirationService, SubscriptionService],
})
export class PaymentsModule {}