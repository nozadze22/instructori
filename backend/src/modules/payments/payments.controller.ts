import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { RolesGuard } from '../auth/auth_guard/guard';
import type { AuthUser } from '../auth/dto/auth-types';
import {
  CreatePaymentCheckoutDto,
  ListPaymentInvoicesQueryDto,
} from './dto/payments.dto';
import { PaymentsService } from './payments.service';
import { SubscriptionService } from './subscription.service';

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('INSTRUCTOR', 'ADMIN')
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly subscriptions: SubscriptionService,
  ) {}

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
    return this.payments.createCheckout(user, dto.serviceSlug.trim(), {
      saveCardForSubscription: dto.saveCardForSubscription,
    });
  }

  /** @deprecated Prefer POST /payments/checkout — kept for older frontends. */
  @Post('subscribe-package')
  subscribePackage(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePaymentCheckoutDto,
  ) {
    return this.checkout(user, dto);
  }

  @Get('subscriptions/me')
  listMySubscriptions(@CurrentUser() user: AuthUser) {
    return this.subscriptions.listMine(user.userId);
  }

  @Post('subscriptions/:id/cancel')
  cancelSubscription(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { immediate?: boolean },
  ) {
    return this.subscriptions.cancelMine(user, id, {
      immediate: body?.immediate === true,
    });
  }

  @Post('subscriptions/:id/resume')
  resumeSubscription(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.subscriptions.resumeMine(user, id);
  }

  @Post('subscriptions/:id/change-card')
  changeCard(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.subscriptions.startChangeCard(user, id);
  }

  @Get('orders/me')
  listMyOrders(@CurrentUser() user: AuthUser) {
    return this.payments.listMyOrders(user.userId);
  }

  @Get('entitlements/me')
  listMyEntitlements(@CurrentUser() user: AuthUser) {
    return this.payments.listMyEntitlements(user.userId);
  }

  @Get('invoices/me')
  listMyInvoices(
    @CurrentUser() user: AuthUser,
    @Query() query: ListPaymentInvoicesQueryDto,
  ) {
    return this.payments.listMyInvoices(user.userId, query);
  }

  @Get('invoices/instructor-options')
  @Roles('ADMIN')
  listInvoiceInstructorOptions() {
    return this.payments.listInvoiceInstructorOptions();
  }

  @Get('invoices')
  @Roles('ADMIN')
  listInvoices(@Query() query: ListPaymentInvoicesQueryDto) {
    return this.payments.listAllInvoices(query);
  }

  @Get('orders/:id')
  getOrder(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.payments.getOrderForInstructor(id, user);
  }
}