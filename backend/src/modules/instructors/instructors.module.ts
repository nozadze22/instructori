import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ChatClientModule } from '../chat-client/chat-client.module';
import { PlatformServicesModule } from '../platform-services/platform-services.module';
import { InstructorsController } from './instructors.controller';
import { PublicInstructorsController } from './public-instructors.controller';
import { InstructorsService } from './instructors.service';

@Module({
  imports: [AuthModule, ChatClientModule, PlatformServicesModule],
  controllers: [InstructorsController, PublicInstructorsController],
  providers: [InstructorsService],
})
export class InstructorsModule {}
