import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { NotificationClientModule } from '../notification-client/notification-client.module';
import { PlatformServicesModule } from '../platform-services/platform-services.module';
import { SmsClientModule } from '../sms-client/sms-client.module';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PendingRegistrationService } from './pending-registration.service';
import { PasswordResetService } from './password-reset.service';
import { AccessGuard } from './auth_guard/access.guard';
import { PublicRoutesAccessGuard } from './auth_guard/public-routes-access.guard';
import { JwtAuthGuard } from './auth_guard/auth_guard';
import { RolesGuard } from './auth_guard/guard';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    NotificationClientModule,
    SmsClientModule,
    forwardRef(() => PlatformServicesModule),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get('JWT_ACCESS_EXPIRES_IN', '15m'),
        },
      }),
    }),
  ],
  controllers: [AuthController, AdminController],
  providers: [
    AuthService,
    PendingRegistrationService,
    PasswordResetService,
    AdminService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    AccessGuard,
    PublicRoutesAccessGuard,
  ],
  exports: [
    AuthService,
    AdminService,
    JwtModule,
    JwtAuthGuard,
    AccessGuard,
    PublicRoutesAccessGuard,
    RolesGuard,
    // AccessGuard needs InstructorEntitlementsService in every importing module.
    PlatformServicesModule,
  ],
})
export class AuthModule {}
