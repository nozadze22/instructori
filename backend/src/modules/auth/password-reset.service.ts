import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { resolvePublicAppUrl } from '../../lib/public-app-url';
import { EmailClientService } from '../email-client/email-client.service';
import { buildPasswordResetEmailContent } from './password-reset-content';
import { refreshTokens } from './refresh-tokens';
import { authenticatableUserWhere } from './user-account-visibility';

const MS_PER_HOUR = 60 * 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 3;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly emailClient: EmailClientService,
  ) {}

  async forgotPassword(email: string): Promise<{ ok: true }> {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email: normalized, ...authenticatableUserWhere() },
      select: {
        id: true,
        email: true,
        fullName: true,
        accessStatus: true,
        isDeactivated: true,
      },
    });

    if (!user || user.accessStatus === 'BLOCKED') {
      return { ok: true };
    }

    const oneHourAgo = new Date(Date.now() - MS_PER_HOUR);
    const recentCount = await this.prisma.passwordResetToken.count({
      where: { userId: user.id, createdAt: { gte: oneHourAgo } },
    });
    if (recentCount >= MAX_REQUESTS_PER_HOUR) {
      return { ok: true };
    }

    const rawToken = this.generateToken();
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = this.expiresAt();

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    await this.sendResetEmail({
      email: user.email,
      fullName: user.fullName,
      token: rawToken,
    });

    return { ok: true };
  }

  async resetPassword(input: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ ok: true }> {
    if (input.newPassword !== input.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const token = input.token.trim();
    if (!token) {
      throw new BadRequestException('Invalid or expired password reset link');
    }

    const tokenHash = this.hashToken(token);
    const now = new Date();

    const row = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      select: {
        id: true,
        userId: true,
        user: {
          select: {
            passwordHash: true,
            accessStatus: true,
          },
        },
      },
    });

    if (!row || row.user.accessStatus === 'BLOCKED') {
      throw new BadRequestException('Invalid or expired password reset link');
    }

    const sameAsCurrent = await bcrypt.compare(
      input.newPassword,
      row.user.passwordHash,
    );
    if (sameAsCurrent) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: row.userId },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      });
      await tx.passwordResetToken.update({
        where: { id: row.id },
        data: { usedAt: now },
      });
      await tx.passwordResetToken.updateMany({
        where: { userId: row.userId, usedAt: null },
        data: { usedAt: now },
      });
      await refreshTokens(tx).deleteMany({ where: { userId: row.userId } });
    });

    return { ok: true };
  }

  private async sendResetEmail(input: {
    email: string;
    fullName: string;
    token: string;
  }): Promise<void> {
    const link = this.resetUrl(input.token);
    const ttlHours = this.ttlHours();
    const siteUrl = resolvePublicAppUrl(this.config);
    const { html, text } = buildPasswordResetEmailContent({
      fullName: input.fullName,
      resetLink: link,
      ttlHours,
      siteUrl,
    });

    try {
      await this.emailClient.sendRaw({
        to: input.email,
        subject: 'პაროლის აღდგენა — Instructorebi',
        text,
        html,
      });
    } catch (error) {
      this.logger.warn(
        `Password reset email failed for ${input.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private resetUrl(token: string): string {
    return `${resolvePublicAppUrl(this.config)}/reset-password?token=${encodeURIComponent(token)}`;
  }

  private ttlHours(): number {
    const raw = Number(this.config.get('PASSWORD_RESET_TTL_HOURS') ?? 2);
    return Number.isFinite(raw) && raw > 0 ? raw : 2;
  }

  private expiresAt(): Date {
    return new Date(Date.now() + this.ttlHours() * MS_PER_HOUR);
  }

  private generateToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}