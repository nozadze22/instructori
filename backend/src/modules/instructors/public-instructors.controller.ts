import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/auth_guard/current_user_decorator';
import { OptionalJwtAuthGuard } from '../auth/auth_guard/optional-jwt-auth.guard';
import type { AuthUser } from '../auth/dto/auth-types';
import { FeaturedInstructorsQueryDto } from './dto/featured-instructors.dto';
import { InstructorCatalogQueryDto } from './dto/instructor-catalog-query.dto';
import { InstructorsService } from './instructors.service';

@Controller('public/instructors')
export class PublicInstructorsController {
  constructor(private readonly instructorsService: InstructorsService) {}

  @Get('featured')
  @UseGuards(OptionalJwtAuthGuard)
  featured(
    @Query() query: FeaturedInstructorsQueryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    const limit = query.limit ?? 6;
    const exposeContact = Boolean(user?.userId);
    return this.instructorsService.listFeaturedTopRated(limit, {
      exposeContact,
    });
  }

  @Get('catalog-preview')
  @UseGuards(OptionalJwtAuthGuard)
  catalogPreview(
    @Query() query: InstructorCatalogQueryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    const limit = query.limit ?? 10;
    const exposeContact = Boolean(user?.userId);
    return this.instructorsService.listPublicCatalogPreview(limit, {
      exposeContact,
      sort: query.sort ?? 'rating',
    });
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  getProfile(@Param('id') id: string, @CurrentUser() user?: AuthUser) {
    return this.instructorsService.getPublicProfile(id, {
      exposeContact: Boolean(user?.userId),
    });
  }
}