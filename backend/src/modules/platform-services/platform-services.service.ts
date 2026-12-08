import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  CreatePlatformServiceDto,
  UpdatePlatformServiceDto,
} from './dto/platform-services.dto';

@Injectable()
export class PlatformServicesService {
  constructor(private readonly prisma: PrismaService) {}

  listActiveCatalog() {
    return this.prisma.platformService.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  listForAdmin() {
    return this.prisma.platformService.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async getBySlug(slug: string) {
    const row = await this.prisma.platformService.findUnique({
      where: { slug },
    });
    if (!row) throw new NotFoundException('Platform service not found');
    return row;
  }

  async getById(id: string) {
    const row = await this.prisma.platformService.findUnique({
      where: { id },
    });
    if (!row) throw new NotFoundException('Platform service not found');
    return row;
  }

  async update(id: string, dto: UpdatePlatformServiceDto) {
    await this.getById(id);
    return this.prisma.platformService.update({
      where: { id },
      data: {
        ...dto,
        durationDays:
          dto.durationDays === undefined ? undefined : dto.durationDays,
      },
    });
  }

  async create(dto: CreatePlatformServiceDto) {
    const slug = dto.slug.trim().toLowerCase();
    try {
      return await this.prisma.platformService.create({
        data: {
          slug,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          priceGel: dto.priceGel,
          durationDays: dto.durationDays ?? null,
          isActive: dto.isActive ?? true,
          sortOrder: dto.sortOrder ?? 0,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Platform service slug already exists');
      }
      throw error;
    }
  }
}