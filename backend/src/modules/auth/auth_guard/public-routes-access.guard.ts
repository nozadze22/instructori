import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { InstructorEntitlementsService } from '../../platform-services/instructor-entitlements.service';
import type { AuthUser } from '../dto/auth-types';

/**
 * Public route catalog/detail stay open for guests and ACTIVE users.
 * Logged-in instructors without ACTIVE access must not load full route data.
 */
@Injectable()
export class PublicRoutesAccessGuard implements CanActivate {
  constructor(private readonly entitlements: InstructorEntitlementsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();

    const user = req.user;
    if (!user) {
      return true;
    }

    if (user.role === 'ADMIN') {
      return true;
    }

    if (user.accessStatus === 'BLOCKED') {
      throw new ForbiddenException('Account is blocked');
    }

    if (user.role === 'INSTRUCTOR' && user.accessStatus !== 'ACTIVE') {
      throw new ForbiddenException('Access pending approval');
    }

    if (
      user.role === 'INSTRUCTOR' &&
      user.accessStatus === 'ACTIVE' &&
      !(await this.entitlements.hasActivePackageAccess(user.userId))
    ) {
      throw new ForbiddenException('Instructor package expired');
    }

    return true;
  }
}