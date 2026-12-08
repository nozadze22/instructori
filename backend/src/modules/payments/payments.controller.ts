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
import { CreatePaymentCheckoutDto } from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('INSTRUCTOR', 'ADMIN')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('offers/:serviceSlug')
  getOffer(
    @CurrentUser() user: AuthUser,
    @Param('serviceSlug') serviceSlug: string,
  ) {
    return this.payments.getOfferForInstructor(user.userId, serviceSlug);
  }

  @Post('checkout')
  checkout(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePaymentCheckoutDto,
  ) {
    return this.payments.createCheckout(user, dto.serviceSlug.trim());
  }

  @Get('orders/me')
  listMyOrders(@CurrentUser() user: AuthUser) {
    return this.payments.listMyOrders(user.userId);
  }

  @Get('orders/:id')
  getOrder(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.payments.getOrderForInstructor(id, user);
  }
}