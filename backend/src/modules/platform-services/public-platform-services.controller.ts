import { Controller, Get } from '@nestjs/common';
import { PlatformServicesService } from './platform-services.service';

@Controller('public/platform-services')
export class PublicPlatformServicesController {
  constructor(private readonly catalog: PlatformServicesService) {}

  @Get()
  list() {
    return this.catalog.listActiveCatalog();
  }
}