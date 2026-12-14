import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { AccessGuard } from '../../auth/access.guard';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { TicketsService } from './tickets.service';

@Controller('tickets')
@UseGuards(JwtAuthGuard, AccessGuard, RolesGuard)
@Roles('USER')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  list() {
    return this.ticketsService.listPublished();
  }

  @Get(':number')
  getByNumber(@Param('number', ParseIntPipe) number: number) {
    return this.ticketsService.getPublishedByNumber(number);
  }
}