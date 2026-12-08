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
import { BankDemoService } from './bank-demo.service';
import {
  CompleteBankDemoSessionDto,
  CreateBankDemoSessionDto,
} from './dto/bank-demo.dto';

@Controller('bank-demo')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('INSTRUCTOR')
export class BankDemoController {
  constructor(private readonly bankDemo: BankDemoService) {}

  @Get('eligibility')
  eligibility(@CurrentUser() user: AuthUser) {
    return this.bankDemo.getEligibility(user);
  }

  @Post('sessions')
  createSession(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBankDemoSessionDto,
  ) {
    return this.bankDemo.createSession(user, dto);
  }

  @Get('sessions/:sessionId')
  getSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
  ) {
    return this.bankDemo.getSession(sessionId, user);
  }

  @Get('sessions/:sessionId/payment')
  getPaymentSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
  ) {
    return this.bankDemo.getPaymentSession(sessionId, user);
  }

  @Post('sessions/:sessionId/complete')
  completeSession(
    @CurrentUser() user: AuthUser,
    @Param('sessionId') sessionId: string,
    @Body() dto: CompleteBankDemoSessionDto,
  ) {
    return this.bankDemo.completeSession(sessionId, user, dto);
  }
}