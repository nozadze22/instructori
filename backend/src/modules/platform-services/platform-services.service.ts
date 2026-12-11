import {
  BadRequestException,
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

  private assertDiscountPercent(discountPercent: number | null | undefined) {
    if (discountPercent == null) return;
    if (
      !Number.isInteger(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 99
    ) {
      throw new BadRequestException(
        'discountPercent must be an integer from 1 to 99 (or empty to clear)',
      );
    }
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
    if (dto.discountPercent !== undefined) {
      this.assertDiscountPercent(dto.discountPercent);
    }

    return this.prisma.platformService.update({
      where: { id },
      data: {
        ...dto,
        durationDays:
          dto.durationDays === undefined ? undefined : dto.durationDays,
        discountPercent:
          dto.discountPercent === undefined ? undefined : dto.discountPercent,
      },
    });
  }

  async remove(id: string) {
    await this.getById(id);

    const orderCount = await this.prisma.paymentOrder.count({
      where: { serviceId: id },
    });
    if (orderCount > 0) {
      throw new ConflictException(
        'Cannot delete platform service with payment orders; deactivate it instead',
      );
    }

    await this.prisma.$transaction([
      this.prisma.instructorServiceEntitlement.deleteMany({
        where: { serviceId: id },
      }),
      this.prisma.platformService.delete({ where: { id } }),
    ]);

    return { deleted: true as const, id };
  }

  async create(dto: CreatePlatformServiceDto) {
    const slug = dto.slug.trim().toLowerCase();
    const discountPercent =
      dto.discountPercent === undefined ? null : dto.discountPercent;
    this.assertDiscountPercent(discountPercent);
    try {
      return await this.prisma.platformService.create({
        data: {
          slug,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          priceGel: dto.priceGel,
          discountPercent,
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