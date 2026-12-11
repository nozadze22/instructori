import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { RolesGuard } from '../auth/auth_guard/guard';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import type { AuthUser } from '../auth/dto/auth-types';
import {
  CreatePlatformServiceDto,
  GrantInstructorEntitlementDto,
  UpdateInstructorEntitlementDto,
  UpdatePlatformServiceDto,
} from './dto/platform-services.dto';
import { InstructorEntitlementsService } from './instructor-entitlements.service';
import { PlatformServicesService } from './platform-services.service';

@Controller('admin/platform-services')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminPlatformServicesController {
  constructor(
    private readonly catalog: PlatformServicesService,
    private readonly entitlements: InstructorEntitlementsService,
  ) {}

  @Get()
  listServices() {
    return this.catalog.listForAdmin();
  }

  @Post()
  createService(@Body() dto: CreatePlatformServiceDto) {
    return this.catalog.create(dto);
  }

  @Patch(':id')
  updateService(@Param('id') id: string, @Body() dto: UpdatePlatformServiceDto) {
    return this.catalog.update(id, dto);
  }

  @Delete(':id')
  deleteService(@Param('id') id: string) {
    return this.catalog.remove(id);
  }

  @Get('instructors/:instructorId/entitlements')
  listInstructorEntitlements(@Param('instructorId') instructorId: string) {
    return this.entitlements.listForInstructor(instructorId);
  }

  @Post('instructors/:instructorId/entitlements')
  grant(
    @CurrentUser() admin: AuthUser,
    @Param('instructorId') instructorId: string,
    @Body() dto: GrantInstructorEntitlementDto,
  ) {
    return this.entitlements.grant(admin, instructorId, dto);
  }

  @Get('services/:serviceId/entitlements')
  listServiceEntitlements(@Param('serviceId') serviceId: string) {
    return this.entitlements.listForService(serviceId);
  }

  @Patch('entitlements/:id')
  updateEntitlement(
    @Param('id') id: string,
    @Body() dto: UpdateInstructorEntitlementDto,
  ) {
    return this.entitlements.update(id, dto);
  }

  @Post('entitlements/:id/revoke')
  revokeEntitlement(@Param('id') id: string) {
    return this.entitlements.revoke(id);
  }
}