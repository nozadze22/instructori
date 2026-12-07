import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminPlatformServicesController } from './admin-platform-services.controller';
import { InstructorEntitlementsService } from './instructor-entitlements.service';
import { PlatformServicesService } from './platform-services.service';
import { PublicPlatformServicesController } from './public-platform-services.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    AdminPlatformServicesController,
    PublicPlatformServicesController,
  ],
  providers: [PlatformServicesService, InstructorEntitlementsService],
  exports: [PlatformServicesService, InstructorEntitlementsService],
})
export class PlatformServicesModule {}