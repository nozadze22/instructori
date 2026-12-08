import {
  Controller,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PaymentsService } from './payments.service';

type RawBodyRequest = Request & { rawBody?: Buffer };

@Controller('payments/bog')
export class BogWebhookController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('callback')
  @HttpCode(200)
  async callback(@Req() req: RawBodyRequest) {
    const rawBody = req.rawBody;
    if (!rawBody?.length) {
      throw new UnauthorizedException('Missing raw body');
    }
    const signature = req.header('callback-signature') ?? req.header('Callback-Signature');
    await this.payments.handleBogCallback(rawBody, signature);
    return { ok: true };
  }
}