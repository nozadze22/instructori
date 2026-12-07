import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { UpdatePlatformServiceDto } from './dto/platform-services.dto';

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
}