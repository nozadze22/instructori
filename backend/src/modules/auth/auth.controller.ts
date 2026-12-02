import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  clearAuthCookies,
  readRefreshToken,
  setAuthCookies,
} from './auth_guard/auth-cookie';
import { JwtAuthGuard } from './auth_guard/auth_guard';
import { CurrentUser } from './auth_guard/current_user_decorator';
import { RolesGuard } from './auth_guard/guard';
import { Roles } from './auth_guard/roles.decorator';
import type { AuthUser } from './dto/auth-types';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  RegisterStudentDto,
  UpdateNameDto,
} from './dto/auth.dto';
import {
  ResendVerificationDto,
  VerifyEmailDto,
} from './dto/email-verification.dto';
import type { EmailVerificationPendingResponse } from './dto/registration-result';
import type { AuthSession } from './auth.service';
import { TurnstileService } from '../../lib/turnstile/turnstile.service';
import { AuthService } from './auth.service';
import { DeleteAccountDto } from './dto/account.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly turnstile: TurnstileService,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    await this.turnstile.verify(dto.turnstileToken, req.ip);
    return this.auth.register(dto);
  }

  @Post('register/student')
  async registerStudent(
    @Body() dto: RegisterStudentDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const actor = await this.auth.tryResolveUserFromRequest(req);
    if (actor?.role !== 'ADMIN') {
      await this.turnstile.verify(dto.turnstileToken, req.ip);
    }
    const createdByAdmin = actor?.role === 'ADMIN';
    const result = await this.auth.registerStudent(dto, createdByAdmin);

    if (this.isEmailVerificationPending(result)) {
      return result;
    }

    if (createdByAdmin) {
      return { user: result.user, createdByAdmin: true as const };
    }

    setAuthCookies(res, result);
    return { user: result.user };
  }

  @Post('verify-email')
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.verifyEmail(dto.token);
    setAuthCookies(res, result);
    return { user: result.user };
  }

  @Post('resend-verification')
  async resendVerification(
    @Body() dto: ResendVerificationDto,
    @Req() req: Request,
  ) {
    await this.turnstile.verify(dto.turnstileToken, req.ip);
    return this.auth.resendEmailVerification(dto.email);
  }

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.turnstile.verify(dto.turnstileToken, req.ip);
    const result = await this.auth.login(dto);
    setAuthCookies(res, result);
    return { user: result.user };
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.refreshSession(readRefreshToken(req));
    setAuthCookies(res, result);
    return { user: result.user };
  }

  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(readRefreshToken(req));
    clearAuthCookies(res);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.getMe(user.userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateName(@CurrentUser() user: AuthUser, @Body() dto: UpdateNameDto) {
    return this.auth.updateName(user.userId, dto);
  }

  @Patch('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.auth.changePassword(user.userId, dto);
  }

  @Post('account/deactivate')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async deactivateAccount(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.deactivateAccount(user.userId);
    clearAuthCookies(res);
    return result;
  }

  @Post('account/delete')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async deleteAccount(
    @CurrentUser() user: AuthUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.deleteAccount(user.userId, dto.password);
    clearAuthCookies(res);
    return result;
  }

  @Get('admin-only')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  adminOnly(@CurrentUser() user: AuthUser) {
    return { ok: true, user };
  }

  private isEmailVerificationPending(
    result: AuthSession | EmailVerificationPendingResponse,
  ): result is EmailVerificationPendingResponse {
    return 'needsEmailVerification' in result && result.needsEmailVerification;
  }
}
