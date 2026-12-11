import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../../../prisma/prisma.service';
import { InstructorEntitlementsService } from '../../platform-services/instructor-entitlements.service';
import type { AuthUser } from '../dto/auth-types';
import { ALLOW_WITHOUT_ACTIVE_PACKAGE_KEY } from './allow-without-active-package.decorator';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: InstructorEntitlementsService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();

    if (!req.user?.userId) {
      throw new UnauthorizedException();
    }

    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        accessStatus: true,
        role: true,
        isDeactivated: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User not found');
    }

    if (user.isDeactivated) {
      throw new ForbiddenException('Account is deactivated');
    }

    if (user.accessStatus === 'BLOCKED') {
      throw new ForbiddenException('Account is blocked');
    }

    if (user.role === 'ADMIN') {
      return true;
    }

    if (user.accessStatus !== 'ACTIVE') {
      throw new ForbiddenException('Access pending approval');
    }

    const allowWithoutPackage = this.reflector.getAllAndOverride<boolean>(
      ALLOW_WITHOUT_ACTIVE_PACKAGE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (
      user.role === 'INSTRUCTOR' &&
      !allowWithoutPackage &&
      !(await this.entitlements.hasActivePackageAccess(req.user.userId))
    ) {
      throw new ForbiddenException('Instructor package expired');
    }

    return true;
  }
}