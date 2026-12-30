import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import type { Request } from 'express';

const HEADER = 'x-theory-assistant-secret';

function secretsEqual(left: string, right: string): boolean {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

@Injectable()
export class AssistantSecretGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('THEORY_ASSISTANT_SECRET')?.trim();
    if (!expected) {
      throw new ServiceUnavailableException(
        'Assistant theory lookup is not configured',
      );
    }

    const request = context.switchToHttp().getRequest<Request>();
    const provided = String(request.headers[HEADER] ?? '').trim();
    if (!provided || !secretsEqual(provided, expected)) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
