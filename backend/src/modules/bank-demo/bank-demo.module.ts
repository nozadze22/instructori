import { Module, forwardRef } from '@nestjs/common';
import { PlatformServicesModule } from '../platform-services/platform-services.module';
import { BankDemoController } from './bank-demo.controller';
import { BankDemoService } from './bank-demo.service';

@Module({
  imports: [forwardRef(() => PlatformServicesModule)],
  controllers: [BankDemoController],
  providers: [BankDemoService],
  exports: [BankDemoService],
})
export class BankDemoModule {}