import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolveAmqpUrl } from './messaging/amqp-url.js';

@Controller()
export class HealthController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  health() {
    const amqpUrl = resolveAmqpUrl(this.config);
    const consumerOff =
      this.config.get<string>('AMQP_CONSUMER_ENABLED')?.trim() === '0';
    const resendKey = this.config.get<string>('RESEND_API_KEY')?.trim();
    const resendFrom = this.config.get<string>('RESEND_FROM')?.trim();
    const frontendUrl = this.config.get<string>('FRONTEND_URL')?.trim();

    const amqpConfigured = Boolean(amqpUrl);
    const resendConfigured = Boolean(resendKey && resendFrom);
    const consumerReady = amqpConfigured && !consumerOff;
    const emailReady = consumerReady && resendConfigured;

    return {
      ok: true,
      service: 'notification',
      email: {
        ready: emailReady,
        amqp: amqpConfigured,
        consumer: consumerOff ? 'disabled' : amqpConfigured ? 'enabled' : 'off',
        resend: resendConfigured,
        frontendUrl: Boolean(frontendUrl),
      },
    };
  }
}