import { Global, Module } from '@nestjs/common';
import { LicenseClientService } from './license-client.service';

@Global()
@Module({
  providers: [LicenseClientService],
  exports: [LicenseClientService],
})
export class LicenseClientModule {}