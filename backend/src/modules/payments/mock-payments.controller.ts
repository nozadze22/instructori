import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { RolesGuard } from '../auth/auth_guard/guard';
import type { AuthUser } from '../auth/dto/auth-types';
import { CompleteMockPaymentDto } from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@Controller('payments/mock')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('INSTRUCTOR', 'ADMIN')
export class MockPaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('checkout/:orderId')
  describeCheckout(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
  ) {
    return this.payments.getMockCheckoutInfo(orderId, user);
  }

  @Post('orders/:orderId/complete')
  complete(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() dto: CompleteMockPaymentDto,
  ) {
    return this.payments.completeMockPayment(orderId, user, dto);
  }
}