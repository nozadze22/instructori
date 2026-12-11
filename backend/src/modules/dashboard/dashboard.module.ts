import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlatformServicesModule } from '../platform-services/platform-services.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [AuthModule, PlatformServicesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
