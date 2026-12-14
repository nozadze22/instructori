import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import type { Contact } from '@prisma/client';

import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import { JwtAuthGuard } from '../auth/auth_guard/auth_guard';
import { Roles } from '../auth/auth_guard/roles.decorator';
import { RolesGuard } from '../auth/auth_guard/guard';
import type { AuthUser } from '../auth/dto/auth-types';
import { ContactService } from './contact.service';
import { CreateInstructorSupportDto } from './dto/instructor-support.dto';

@Controller('support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('INSTRUCTOR', 'ADMIN')
export class SupportController {
  constructor(private readonly contactService: ContactService) {}

  @Post('instructor')
  createInstructor(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateInstructorSupportDto,
  ): Promise<Contact> {
    return this.contactService.createInstructorSupport(user.userId, dto);
  }
}