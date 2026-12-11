import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailClientService } from '../email-client/email-client.service';
import { NotificationClientService } from '../notification-client/notification-client.service';
import { SmsClientService } from '../sms-client/sms-client.service';
import { findInstructorByCodeForStudentLink } from '../profile/instructor-code.util';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  RegisterStudentDto,
  UpdateNameDto,
} from './dto/auth.dto';
import type { Role as PrismaRole } from '@prisma/client';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import type {
  AccessSource,
  AccessStatus,
  AuthUser,
  InstructorPackageAccess,
  Role,
} from './dto/auth-types';
import { ACCESS_TOKEN_COOKIE } from './auth_guard/auth-cookie';
import type { EmailVerificationPendingResponse } from './dto/registration-result';
import {
  PendingRegistrationService,
  type InstructorPendingPayload,
  type StudentPendingPayload,
} from './pending-registration.service';
import { refreshTokens } from './refresh-tokens';
import { authenticatableUserWhere } from './user-account-visibility';

type AccessJwtPayload = {
  sub: string;
  email: string;
  fullName: string;
  role: AuthUser['role'];
  accessStatus?: AccessStatus;
  accessSource?: AccessSource | null;
  sv?: number;
  purpose?: string;
};

export type AuthTokenUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  accessStatus: AccessStatus;
  accessSource: AccessSource | null;
};

type DbAuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: PrismaRole;
  accessStatus: AccessStatus;
  accessSource: AccessSource | null;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly notificationClient: NotificationClientService,
    private readonly emailClient: EmailClientService,
    private readonly pendingRegistration: PendingRegistrationService,
    private readonly smsClient: SmsClientService,
    private readonly entitlements: InstructorEntitlementsService,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<EmailVerificationPendingResponse> {
    return this.pendingRegistration.beginInstructorRegistration(dto);
  }

  async registerStudent(
    dto: RegisterStudentDto,
    createdByAdmin = false,
  ): Promise<AuthSession | EmailVerificationPendingResponse> {
    if (createdByAdmin) {
      return this.registerStudentImmediate(dto);
    }
    return this.pendingRegistration.beginStudentRegistration(dto);
  }

  async verifyEmail(token: string): Promise<AuthSession> {
    const pending = await this.pendingRegistration.findValidByToken(token);
    if (!pending) {
      throw new BadRequestException('Invalid or expired verification link');
    }

    const sessionUserSelect = {
      id: true,
      email: true,
      fullName: true,
      role: true,
      accessStatus: true,
      accessSource: true,
    } as const;

    const existing = await this.prisma.user.findUnique({
      where: { email: pending.email },
      select: sessionUserSelect,
    });
    if (existing) {
      await this.pendingRegistration.deleteById(pending.id);
      return this.issueSession(this.toAuthTokenUser(existing), {
        replaceAllSessions: true,
      });
    }

    let user: DbAuthUser;

    try {
      if (pending.kind === 'INSTRUCTOR') {
        const payload =
          this.pendingRegistration.parseInstructorPayload(pending);
        user = await this.createInstructorUser({
          email: pending.email,
          fullName: pending.fullName,
          passwordHash: pending.passwordHash,
          payload,
        });
      } else {
        const payload = this.pendingRegistration.parseStudentPayload(pending);
        user = await this.createStudentUser({
          email: pending.email,
          fullName: pending.fullName,
          passwordHash: pending.passwordHash,
          payload,
        });
      }
    } catch (error) {
      if (this.isPrismaUniqueViolation(error)) {
        const raced = await this.prisma.user.findUnique({
          where: { email: pending.email },
          select: sessionUserSelect,
        });
        if (raced) {
          await this.pendingRegistration.deleteById(pending.id);
          return this.issueSession(this.toAuthTokenUser(raced), {
            replaceAllSessions: true,
          });
        }
      }
      throw error;
    }

    await this.pendingRegistration.deleteById(pending.id);

    return this.issueSession(this.toAuthTokenUser(user), {
      replaceAllSessions: true,
    });
  }

  async resendEmailVerification(email: string): Promise<{ ok: true }> {
    await this.pendingRegistration.resendVerification(email);
    return { ok: true };
  }

  private async registerStudentImmediate(
    dto: RegisterStudentDto,
  ): Promise<AuthSession> {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const email = dto.email.trim().toLowerCase();
    const instructorCode = dto.instructorCode?.trim().toUpperCase();

    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email already registered');

    let linkedInstructorId: string | undefined;
    if (instructorCode) {
      const instructor = await findInstructorByCodeForStudentLink(
        this.prisma,
        instructorCode,
      );
      linkedInstructorId = instructor.id;
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.createStudentUser({
      email,
      fullName: dto.fullName.trim(),
      passwordHash,
      payload: {
        phone: dto.phone.trim(),
        ...(linkedInstructorId ? { linkedInstructorId } : {}),
      },
    });

    return this.issueSession(this.toAuthTokenUser(user), {
      replaceAllSessions: true,
    });
  }

  private async createInstructorUser(input: {
    email: string;
    fullName: string;
    passwordHash: string;
    payload: InstructorPendingPayload;
  }): Promise<DbAuthUser> {
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash: input.passwordHash,
        role: 'INSTRUCTOR',
        accessStatus: 'PENDING',
        instructorCode: await this.generateUniqueInstructorCode(),
        instructorCategories: input.payload.instructorCategories,
        profile: {
          create: {
            city: input.payload.city,
            phone: input.payload.phone,
          },
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
      },
    });

    this.notificationClient.publishInstructorRegistration({
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      city: input.payload.city,
    });

    this.smsClient.notifyAdminInstructorRegistered({
      fullName: user.fullName,
      email: user.email,
      city: input.payload.city,
    });

    void this.emailClient.sendAccessPending({
      email: user.email,
      fullName: user.fullName,
    });

    return user;
  }

  private async createStudentUser(input: {
    email: string;
    fullName: string;
    passwordHash: string;
    payload: StudentPendingPayload;
  }): Promise<DbAuthUser> {
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash: input.passwordHash,
        role: 'USER',
        accessStatus: 'ACTIVE',
        ...(input.payload.linkedInstructorId
          ? { linkedInstructorId: input.payload.linkedInstructorId }
          : {}),
        profile: { create: { phone: input.payload.phone } },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
      },
    });

    this.notificationClient.publishStudentRegistration({
      studentId: user.id,
      studentFullName: user.fullName,
      instructorId: input.payload.linkedInstructorId ?? null,
    });

    return user;
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, ...authenticatableUserWhere() },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        passwordHash: true,
        isDeactivated: true,
      },
    });
    if (!user) {
      if (await this.pendingRegistration.hasActivePending(email)) {
        throw new UnauthorizedException('Email verification pending');
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    if (user.accessStatus === 'BLOCKED') {
      throw new UnauthorizedException('Account is blocked');
    }

    if (user.isDeactivated) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isDeactivated: false, deactivatedAt: null },
      });
    }

    return this.issueSession(this.toAuthTokenUser(user), {
      replaceAllSessions: true,
    });
  }

  async tryResolveUserFromRequest(req: {
    cookies?: Record<string, unknown>;
  }): Promise<AuthUser | null> {
    const raw = req.cookies?.[ACCESS_TOKEN_COOKIE];
    if (typeof raw !== 'string' || !raw.trim()) {
      return null;
    }

    let payload: AccessJwtPayload;
    try {
      payload = this.jwt.verify(raw);
    } catch {
      return null;
    }

    if (payload.purpose) {
      return null;
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, ...authenticatableUserWhere() },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        sessionVersion: true,
        isDeactivated: true,
      },
    });

    if (!user) {
      return null;
    }

    if ((payload.sv ?? 0) !== user.sessionVersion) {
      return null;
    }

    if (user.accessStatus === 'BLOCKED') {
      return null;
    }

    if (user.isDeactivated) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      accessStatus: user.accessStatus,
      accessSource: user.accessSource,
    };
  }

  async getMe(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        instructorCode: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');
    if (user.accessStatus === 'BLOCKED') {
      await refreshTokens(this.prisma).deleteMany({ where: { userId } });
      throw new UnauthorizedException('Account is blocked');
    }

    const flags = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isDeactivated: true, deletedAt: true },
    });
    if (!flags || flags.deletedAt) {
      throw new UnauthorizedException('User not found');
    }
    if (flags.isDeactivated) {
      throw new UnauthorizedException('Account is deactivated');
    }

    const enriched = await this.enrichAuthUser(this.toAuthTokenUser(user));
    return {
      ...enriched,
      instructorCode: user.instructorCode,
    };
  }

  async updateName(userId: string, dto: UpdateNameDto): Promise<AuthUser> {
    const fullName = dto.fullName.trim();
    if (fullName.length < 2) {
      throw new BadRequestException('Name must be at least 2 characters');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { fullName },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
      },
    });
    return this.toAuthUser(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true, accessStatus: true },
    });
    if (!user) throw new UnauthorizedException('User not found');

    if (user.accessStatus === 'BLOCKED') {
      throw new UnauthorizedException('Account is blocked');
    }

    const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!ok) {
      throw new BadRequestException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      });
      await refreshTokens(tx).deleteMany({ where: { userId } });
    });

    return { ok: true };
  }

  async issueSession(
    user: AuthTokenUser,
    options: { replaceAllSessions?: boolean } = {},
  ): Promise<AuthSession> {
    const { replaceAllSessions = false } = options;
    const refreshToken = randomBytes(48).toString('base64url');
    const tokenHash = this.hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    let sessionVersion: number;

    if (replaceAllSessions) {
      const updated = await this.prisma.$transaction(async (tx) => {
        const nextUser = await tx.user.update({
          where: { id: user.id },
          data: { sessionVersion: { increment: 1 } },
          select: { sessionVersion: true },
        });
        await refreshTokens(tx).deleteMany({ where: { userId: user.id } });
        await refreshTokens(tx).create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });
        return nextUser;
      });
      sessionVersion = updated.sessionVersion;
    } else {
      const current = await this.prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { sessionVersion: true },
      });
      sessionVersion = current.sessionVersion;
      await refreshTokens(this.prisma).create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    }

    const accessExpiresIn =
      this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m';
    const accessToken = this.jwt.sign(
      {
        sub: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        accessStatus: user.accessStatus,
        accessSource: user.accessSource,
        sv: sessionVersion,
      },
      { expiresIn: accessExpiresIn as `${number}m` },
    );

    return {
      accessToken,
      refreshToken,
      user: await this.enrichAuthUser(user),
    };
  }

  async refreshSession(refreshToken: string | null): Promise<AuthSession> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const tokenHash = this.hashRefreshToken(refreshToken);
    const stored = await refreshTokens(this.prisma).findUnique({
      where: { tokenHash },
    });

    if (!stored || stored.expiresAt.getTime() <= Date.now()) {
      if (stored) {
        await refreshTokens(this.prisma).delete({ where: { id: stored.id } });
      }
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.requireActiveUser(stored.userId);

    await refreshTokens(this.prisma).delete({ where: { id: stored.id } });

    return this.issueSession(user);
  }

  async logout(refreshToken: string | null) {
    if (refreshToken) {
      const tokenHash = this.hashRefreshToken(refreshToken);
      await refreshTokens(this.prisma).deleteMany({ where: { tokenHash } });
    }
    return { ok: true };
  }

  private async requireActiveUser(userId: string): Promise<AuthTokenUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...authenticatableUserWhere() },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        isDeactivated: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');

    if (user.accessStatus === 'BLOCKED') {
      await refreshTokens(this.prisma).deleteMany({ where: { userId } });
      throw new UnauthorizedException('Account is blocked');
    }

    if (user.isDeactivated) {
      await refreshTokens(this.prisma).deleteMany({ where: { userId } });
      throw new UnauthorizedException('Account is deactivated');
    }

    return this.toAuthTokenUser(user);
  }

  async deactivateAccount(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...authenticatableUserWhere() },
      select: { id: true, role: true, isDeactivated: true },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Admin accounts cannot be deactivated');
    }

    if (user.isDeactivated) {
      return { ok: true, alreadyDeactivated: true as const };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          isDeactivated: true,
          deactivatedAt: new Date(),
          sessionVersion: { increment: 1 },
        },
      });
      await refreshTokens(tx).deleteMany({ where: { userId } });
    });

    return { ok: true };
  }

  async deleteAccount(userId: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, ...authenticatableUserWhere() },
      select: {
        id: true,
        role: true,
        passwordHash: true,
        email: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Admin accounts cannot be deleted');
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
      throw new BadRequestException('Current password is incorrect');
    }

    const unusablePasswordHash = await bcrypt.hash(
      randomBytes(32).toString('hex'),
      10,
    );
    const anonymizedEmail = `deleted.${user.id}@removed.instructori.local`;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.updateMany({
        where: { linkedInstructorId: userId },
        data: { linkedInstructorId: null },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          email: anonymizedEmail,
          fullName: 'წაშლილი მომხმარებელი',
          passwordHash: unusablePasswordHash,
          instructorCode: null,
          instructorCategories: [],
          isDeactivated: true,
          deactivatedAt: new Date(),
          deletedAt: new Date(),
          sessionVersion: { increment: 1 },
        },
      });

      await tx.profile.updateMany({
        where: { userId },
        data: {
          bio: null,
          phone: null,
          avatarUrl: null,
          city: null,
          workingHours: null,
          hourlyRate: null,
          packageDeal: null,
        },
      });

      await refreshTokens(tx).deleteMany({ where: { userId } });
    });

    return { ok: true };
  }

  toAuthTokenUser(user: DbAuthUser): AuthTokenUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      accessStatus: user.accessStatus,
      accessSource: user.accessSource,
    };
  }

  private async generateUniqueInstructorCode(): Promise<string> {
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = randomBytes(4).toString('hex').toUpperCase();
      const taken = await this.prisma.user.findUnique({
        where: { instructorCode: code },
        select: { id: true },
      });
      if (!taken) return code;
    }
    throw new BadRequestException('Could not generate instructor code');
  }

  private isPrismaUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code: string }).code === 'P2002'
    );
  }

  private hashRefreshToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private toAuthUser(user: AuthTokenUser): AuthUser {
    return {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      accessStatus: user.accessStatus,
      accessSource: user.accessSource,
    };
  }

  private async resolveInstructorPackageAccess(
    user: AuthUser,
  ): Promise<InstructorPackageAccess | null> {
    if (user.role !== 'INSTRUCTOR' || user.accessStatus !== 'ACTIVE') {
      return null;
    }
    const hasAccess = await this.entitlements.hasActivePackageAccess(
      user.userId,
    );
    return hasAccess ? 'ACTIVE' : 'EXPIRED';
  }

  private async enrichAuthUser(user: AuthTokenUser): Promise<AuthUser> {
    const base = this.toAuthUser(user);
    if (base.role !== 'INSTRUCTOR' || base.accessStatus !== 'ACTIVE') {
      return base;
    }
    const [instructorPackageAccess, instructorOnFreePackage] =
      await Promise.all([
        this.resolveInstructorPackageAccess(base),
        this.entitlements.hasActiveFreePackageAccess(base.userId),
      ]);
    return {
      ...base,
      ...(instructorPackageAccess == null
        ? {}
        : { instructorPackageAccess }),
      instructorOnFreePackage,
    };
  }
}
