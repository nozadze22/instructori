import { Controller, Get, Query, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { RolesGuard } from '../auth/auth_guard/guard';
import { ContactService } from './contact.service';
import { ListAdminContactsQueryDto } from './dto/list-admin-contacts.dto';

@Controller('admin/contacts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminContactsController {
  constructor(private readonly contactService: ContactService) {}

  @Get()
  list(@Query() query: ListAdminContactsQueryDto) {
    return this.contactService.listForAdmin({
      channel: query.channel ?? 'support',
      limit: query.limit,
    });
  }
}