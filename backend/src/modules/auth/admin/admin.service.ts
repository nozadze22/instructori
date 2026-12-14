import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../prisma/prisma.service';
import { ChatClientService } from '../../chat-client/chat-client.service';
import { EmailClientService } from '../../email-client/email-client.service';
import { NotificationClientService } from '../../notification-client/notification-client.service';
import { resolvePublicAppUrl } from '../../../lib/public-app-url';
import { activeEntitlementWhere } from '../../platform-services/entitlement.util';
import { AuthService } from '../auth.service';
import type { AuthUser } from '../dto/auth-types';
import type { StudentPendingPayload } from '../pending-registration.service';
import type { Prisma } from '@prisma/client';
import {
  AdminBroadcastEmailDto,
  AdminCreateDto,
  AdminLoginDto,
  AdminStudentFilter,
  AdminStudentOrder,
  AdminStudentPeriod,
  AdminStudentSort,
  BroadcastSystemMessageDto,
  ListAdminStudentsQueryDto,
  UpdateSystemMessageBroadcastDto,
  UpdateUserAccessDto,
} from './admin.dto';

type AdminStudentListRow = {
  id: string;
  kind: 'CONFIRMED' | 'PENDING_EMAIL';
  email: string;
  fullName: string;
  phone: string | null;
  createdAt: string;
  linkedInstructor: {
    id: string;
    fullName: string;
    email: string;
  } | null;
};

type AdminInstructorListRow = {
  id: string;
  fullName: string;
  email: string;
  accessStatus: string;
  studentCount: number;
  lastStudentRegisteredAt: string | null;
  createdAt: string;
};

function registrationCreatedAtFilter(
  period: AdminStudentPeriod,
): Prisma.UserWhereInput | null {
  if (period === 'all') return null;
  const now = new Date();
  if (period === '7d') {
    const since = new Date(now);
    since.setDate(since.getDate() - 7);
    return { createdAt: { gte: since } };
  }
  if (period === '30d') {
    const since = new Date(now);
    since.setDate(since.getDate() - 30);
    return { createdAt: { gte: since } };
  }
  const before = new Date(now);
  before.setDate(before.getDate() - 30);
  return { createdAt: { lt: before } };
}

function appendUserWhereAnd(
  where: Prisma.UserWhereInput,
  clause: Prisma.UserWhereInput,
): void {
  const current = where.AND;
  const list: Prisma.UserWhereInput[] = current
    ? Array.isArray(current)
      ? [...current]
      : [current]
    : [];
  list.push(clause);
  where.AND = list;
}

function matchesPendingPeriod(
  createdAt: Date,
  period: AdminStudentPeriod,
): boolean {
  if (period === 'all') return true;
  const now = Date.now();
  const ts = createdAt.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (period === '7d') return ts >= now - 7 * day;
  if (period === '30d') return ts >= now - 30 * day;
  return ts < now - 30 * day;
}

function sortAdminStudentRows(
  rows: AdminStudentListRow[],
  sort: AdminStudentSort,
  order: AdminStudentOrder,
) {
  const direction = order === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    switch (sort) {
      case 'fullName':
        return (
          direction * a.fullName.localeCompare(b.fullName, 'ka', { sensitivity: 'base' })
        );
      case 'email':
        return direction * a.email.localeCompare(b.email, 'en', { sensitivity: 'base' });
      case 'instructor': {
        const aName = a.linkedInstructor?.fullName ?? '';
        const bName = b.linkedInstructor?.fullName ?? '';
        if (!aName && bName) return 1;
        if (aName && !bName) return -1;
        return (
          direction *
          aName.localeCompare(bName, 'ka', { sensitivity: 'base' })
        );
      }
      case 'createdAt':
      default:
        return (
          direction *
          (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        );
    }
  });
}

function sortAdminInstructorRows(
  rows: AdminInstructorListRow[],
  sort: AdminStudentSort,
  order: AdminStudentOrder,
) {
  const direction = order === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    switch (sort) {
      case 'studentCount':
        return direction * (a.studentCount - b.studentCount);
      case 'email':
        return direction * a.email.localeCompare(b.email, 'en', { sensitivity: 'base' });
      case 'createdAt':
        return (
          direction *
          (new Date(a.lastStudentRegisteredAt ?? 0).getTime() -
            new Date(b.lastStudentRegisteredAt ?? 0).getTime())
        );
      case 'fullName':
      case 'instructor':
      default:
        return (
          direction *
          a.fullName.localeCompare(b.fullName, 'ka', { sensitivity: 'base' })
        );
    }
  });
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly notifications: NotificationClientService,
    private readonly chatClient: ChatClientService,
    private readonly emailClient: EmailClientService,
    private readonly config: ConfigService,
  ) {}

  private appUrlForEmail(): string {
    return resolvePublicAppUrl(this.config);
  }

  async getSetupStatus() {
    const adminCount = await this.prisma.user.count({
      where: { role: 'ADMIN' },
    });
    return { needsSetup: adminCount === 0 };
  }

  async adminSetup(dto: AdminCreateDto) {
    const { needsSetup } = await this.getSetupStatus();
    if (!needsSetup) {
      throw new ForbiddenException('Admin already exists');
    }
    const user = await this.createAdminUser(dto);
    return this.auth.issueSession(this.auth.toAuthTokenUser(user), {
      replaceAllSessions: true,
    });
  }

  async adminCreate(dto: AdminCreateDto) {
    const user = await this.createAdminUser(dto);
    return {
      user: {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        accessStatus: user.accessStatus,
        accessSource: user.accessSource,
      },
    };
  }

  async adminLogin(dto: AdminLoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        passwordHash: true,
      },
    });

    if (!user || user.role !== 'ADMIN') {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.accessStatus === 'BLOCKED') {
      throw new UnauthorizedException('Account is blocked');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.auth.issueSession(
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        accessStatus: user.accessStatus,
        accessSource: user.accessSource,
      },
      { replaceAllSessions: true },
    );
  }

  async listUsers(query: { deleted?: boolean } = {}) {
    const deletedOnly = query.deleted === true;

    const [users, deletedCount] = await Promise.all([
      this.prisma.user.findMany({
        where: {
          role: 'INSTRUCTOR',
          deletedAt: deletedOnly ? { not: null } : null,
        },
        orderBy: deletedOnly
          ? { deletedAt: 'desc' }
          : { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          accessStatus: true,
          accessSource: true,
          accessGrantedAt: true,
          createdAt: true,
          deletedAt: true,
        },
      }),
      deletedOnly
        ? Promise.resolve(0)
        : this.prisma.user.count({
            where: { role: 'INSTRUCTOR', deletedAt: { not: null } },
          }),
    ]);

    if (users.length === 0) {
      return { users: [], deletedCount };
    }

    const activeFreePackageByInstructor = new Map<string, string>();
    if (!deletedOnly) {
      const now = new Date();
      const freeRows =
        await this.prisma.instructorServiceEntitlement.findMany({
          where: {
            instructorId: { in: users.map((user) => user.id) },
            ...activeEntitlementWhere(now),
            OR: [{ isFree: true }, { customPriceGel: 0 }],
          },
          select: {
            instructorId: true,
            purchasedServiceName: true,
            service: { select: { name: true } },
            startsAt: true,
          },
          orderBy: { startsAt: 'desc' },
        });

      for (const row of freeRows) {
        if (activeFreePackageByInstructor.has(row.instructorId)) continue;
        const label =
          row.purchasedServiceName?.trim() || row.service.name.trim();
        activeFreePackageByInstructor.set(row.instructorId, label);
      }
    }

    return {
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        accessStatus: user.accessStatus,
        accessSource: user.accessSource,
        accessGrantedAt: user.accessGrantedAt,
        createdAt: user.createdAt,
        deletedAt: user.deletedAt,
        activeFreePackageName: deletedOnly
          ? null
          : (activeFreePackageByInstructor.get(user.id) ?? null),
      })),
      deletedCount,
    };
  }

  async listStudents(query: ListAdminStudentsQueryDto = {}) {
    const now = new Date();
    const filter: AdminStudentFilter = query.filter ?? 'all';
    const sort: AdminStudentSort = query.sort ?? 'createdAt';
    const order: AdminStudentOrder = query.order ?? 'desc';
    const period: AdminStudentPeriod = query.period ?? 'all';
    const q = query.q?.trim() ?? '';

    const pendingWhere = {
      kind: 'STUDENT' as const,
      expiresAt: { gt: now },
    };

    const period7 = registrationCreatedAtFilter('7d');
    const period30 = registrationCreatedAtFilter('30d');
    const periodOlder = registrationCreatedAtFilter('older');

    const [
      confirmedCount,
      pendingCount,
      instructorsWithStudentsCount,
      registeredLast7Days,
      registeredLast30Days,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'USER' } }),
      this.prisma.pendingRegistration.count({ where: pendingWhere }),
      this.prisma.user.count({
        where: {
          role: 'INSTRUCTOR',
          students: { some: { role: 'USER' } },
        },
      }),
      period7
        ? this.prisma.user.count({
            where: { role: 'USER', AND: [period7] },
          })
        : Promise.resolve(0),
      period30
        ? this.prisma.user.count({
            where: { role: 'USER', AND: [period30] },
          })
        : Promise.resolve(0),
    ]);

    const counts = {
      all: confirmedCount + pendingCount,
      CONFIRMED: confirmedCount,
      PENDING_EMAIL: pendingCount,
      instructors: instructorsWithStudentsCount,
    };

    const analytics = {
      registeredLast7Days,
      registeredLast30Days,
      registeredOlderThan30Days: periodOlder
        ? await this.prisma.user.count({
            where: { role: 'USER', AND: [periodOlder] },
          })
        : 0,
    };

    if (filter === 'instructors') {
      const instructors = await this.listInstructorsWithStudents({
        q,
        sort,
        order,
        period,
      });
      return {
        view: 'instructors' as const,
        students: [],
        instructors,
        counts,
        analytics,
      };
    }

    const includeConfirmed =
      filter === 'all' || filter === 'CONFIRMED';
    const includePending =
      filter === 'all' || filter === 'PENDING_EMAIL';

    const userWhere: Prisma.UserWhereInput = { role: 'USER' };
    const periodFilter = registrationCreatedAtFilter(period);
    if (periodFilter) {
      appendUserWhereAnd(userWhere, periodFilter);
    }
    if (q) {
      appendUserWhereAnd(userWhere, {
        OR: [
          { fullName: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
          {
            profile: {
              is: { phone: { contains: q, mode: 'insensitive' } },
            },
          },
          {
            linkedInstructor: {
              is: { fullName: { contains: q, mode: 'insensitive' } },
            },
          },
          {
            linkedInstructor: {
              is: { email: { contains: q, mode: 'insensitive' } },
            },
          },
        ],
      });
    }

    const [users, pendingRows] = await Promise.all([
      includeConfirmed
        ? this.prisma.user.findMany({
            where: userWhere,
            select: {
              id: true,
              email: true,
              fullName: true,
              accessStatus: true,
              isDeactivated: true,
              deletedAt: true,
              createdAt: true,
              linkedInstructor: {
                select: { id: true, fullName: true, email: true },
              },
              profile: { select: { phone: true } },
            },
          })
        : Promise.resolve([]),
      includePending
        ? this.prisma.pendingRegistration.findMany({
            where: pendingWhere,
            select: {
              id: true,
              email: true,
              fullName: true,
              payload: true,
              createdAt: true,
              expiresAt: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const instructorIds = new Set<string>();
    for (const row of pendingRows) {
      const payload = row.payload as StudentPendingPayload;
      if (payload.linkedInstructorId) {
        instructorIds.add(payload.linkedInstructorId);
      }
    }

    const instructorsLookup =
      instructorIds.size > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: [...instructorIds] } },
            select: { id: true, fullName: true, email: true },
          })
        : [];
    const instructorById = new Map(
      instructorsLookup.map((instructor) => [instructor.id, instructor]),
    );

    const qLower = q.toLowerCase();

    const confirmed = users.map((user) => ({
      id: user.id,
      kind: 'CONFIRMED' as const,
      email: user.email,
      fullName: user.fullName,
      phone: user.profile?.phone ?? null,
      accessStatus: user.accessStatus,
      isDeactivated: user.isDeactivated,
      deletedAt: user.deletedAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      linkedInstructor: user.linkedInstructor,
    }));

    const pending = pendingRows
      .map((row) => {
        const payload = row.payload as StudentPendingPayload;
        const linkedInstructorId = payload.linkedInstructorId;
        const linkedInstructor = linkedInstructorId
          ? (instructorById.get(linkedInstructorId) ?? null)
          : null;
        return {
          id: row.id,
          kind: 'PENDING_EMAIL' as const,
          email: row.email,
          fullName: row.fullName,
          phone: payload.phone ?? null,
          accessStatus: null,
          isDeactivated: false,
          deletedAt: null,
          createdAt: row.createdAt.toISOString(),
          emailVerificationExpiresAt: row.expiresAt.toISOString(),
          linkedInstructor,
        };
      })
      .filter((student) => {
        if (!matchesPendingPeriod(new Date(student.createdAt), period)) {
          return false;
        }
        if (!q) return true;
        return (
          student.fullName.toLowerCase().includes(qLower) ||
          student.email.toLowerCase().includes(qLower) ||
          (student.phone?.toLowerCase().includes(qLower) ?? false) ||
          (student.linkedInstructor?.fullName.toLowerCase().includes(qLower) ??
            false) ||
          (student.linkedInstructor?.email.toLowerCase().includes(qLower) ??
            false)
        );
      });

    const students = sortAdminStudentRows(
      [...pending, ...confirmed],
      sort,
      order,
    );

    return {
      view: 'students' as const,
      students,
      instructors: [],
      counts,
      analytics,
    };
  }

  private async listInstructorsWithStudents(input: {
    q: string;
    sort: AdminStudentSort;
    order: AdminStudentOrder;
    period: AdminStudentPeriod;
  }) {
    const studentPeriod = registrationCreatedAtFilter(input.period);
    const studentWhere: Prisma.UserWhereInput = { role: 'USER' };
    if (studentPeriod) {
      studentWhere.AND = [studentPeriod];
    }

    const instructorWhere: Prisma.UserWhereInput = {
      role: 'INSTRUCTOR',
      students: { some: studentWhere },
    };

    if (input.q) {
      instructorWhere.AND = [
        {
          OR: [
            { fullName: { contains: input.q, mode: 'insensitive' } },
            { email: { contains: input.q, mode: 'insensitive' } },
            {
              students: {
                some: {
                  ...studentWhere,
                  OR: [
                    {
                      fullName: {
                        contains: input.q,
                        mode: 'insensitive',
                      },
                    },
                    {
                      email: { contains: input.q, mode: 'insensitive' },
                    },
                  ],
                },
              },
            },
          ],
        },
      ];
    }

    const rows = await this.prisma.user.findMany({
      where: instructorWhere,
      select: {
        id: true,
        fullName: true,
        email: true,
        accessStatus: true,
        createdAt: true,
        students: {
          where: studentWhere,
          select: { createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            students: {
              where: studentWhere,
            },
          },
        },
      },
    });

    const instructors: AdminInstructorListRow[] = rows.map((row) => ({
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      accessStatus: row.accessStatus,
      studentCount: row._count.students,
      lastStudentRegisteredAt:
        row.students[0]?.createdAt.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));

    return sortAdminInstructorRows(instructors, input.sort, input.order);
  }

  async getStats() {
    const since = new Date();
    since.setDate(since.getDate() - 6);
    since.setHours(0, 0, 0, 0);

    const [
      totalInstructors,
      activeInstructors,
      pendingInstructors,
      blockedInstructors,
      totalRoutes,
      publishedRoutes,
      systemRoutes,
      routesWithVoice,
      recentInstructors,
      routes,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'INSTRUCTOR' } }),
      this.prisma.user.count({
        where: { role: 'INSTRUCTOR', accessStatus: 'ACTIVE' },
      }),
      this.prisma.user.count({
        where: { role: 'INSTRUCTOR', accessStatus: 'PENDING' },
      }),
      this.prisma.user.count({
        where: { role: 'INSTRUCTOR', accessStatus: 'BLOCKED' },
      }),
      this.prisma.route.count(),
      this.prisma.route.count({ where: { isPublished: true } }),
      this.prisma.route.count({ where: { visibility: 'SYSTEM' } }),
      this.prisma.route.count({
        where: { steps: { some: {} } },
      }),
      this.prisma.user.findMany({
        where: { role: 'INSTRUCTOR', createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      this.prisma.route.findMany({
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          city: true,
          isPublished: true,
          visibility: true,
          sourceKey: true,
          path: true,
          updatedAt: true,
          _count: { select: { steps: true } },
        },
      }),
    ]);

    const dayKeys: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const day = new Date(since);
      day.setDate(since.getDate() + i);
      dayKeys.push(day.toISOString().slice(0, 10));
    }

    const countsByDay = Object.fromEntries(dayKeys.map((key) => [key, 0]));
    for (const user of recentInstructors) {
      const key = user.createdAt.toISOString().slice(0, 10);
      if (key in countsByDay) countsByDay[key] += 1;
    }

    return {
      users: {
        total: totalInstructors,
        active: activeInstructors,
        pending: pendingInstructors,
        blocked: blockedInstructors,
      },
      routes: {
        total: totalRoutes,
        published: publishedRoutes,
        system: systemRoutes,
        withVoice: routesWithVoice,
      },
      registrationsByDay: dayKeys.map((date) => ({
        date,
        count: countsByDay[date] ?? 0,
      })),
      routesList: routes.map((route) => ({
        id: route.id,
        title: route.title,
        city: route.city,
        isPublished: route.isPublished,
        visibility: route.visibility,
        sourceKey: route.sourceKey,
        stepsCount: route._count.steps,
        pathPoints: Array.isArray(route.path) ? route.path.length : 0,
        updatedAt: route.updatedAt.toISOString(),
      })),
    };
  }

  async listEmailRecipients() {
    const users = await this.prisma.user.findMany({
      where: {
        role: { in: ['INSTRUCTOR', 'USER'] },
        accessStatus: { not: 'BLOCKED' },
      },
      orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        profile: { select: { avatarUrl: true } },
      },
    });

    return {
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        accessStatus: user.accessStatus,
        avatarUrl: user.profile?.avatarUrl ?? null,
      })),
    };
  }

  async broadcastAdminEmail(dto: AdminBroadcastEmailDto) {
    const subject = dto.subject.trim();
    const body = dto.body.trim();
    if (!subject || !body) {
      throw new BadRequestException('Subject and body are required');
    }

    if (!this.emailClient.isEnabled()) {
      throw new BadRequestException(
        'Email queue is not configured (set EVENT_TRANSPORT=amqp and AMQP_URL)',
      );
    }

    const recipients = await this.resolveEmailRecipients(dto);
    if (recipients.length === 0) {
      throw new BadRequestException('No recipients match this audience');
    }

    const siteUrl = this.appUrlForEmail();

    await this.emailClient.queueAdminBroadcast({
      subject,
      body,
      siteUrl,
      recipients: recipients.map((user) => ({
        email: user.email,
        fullName: user.fullName,
      })),
    });

    return {
      ok: true,
      queued: true,
      recipientCount: recipients.length,
    };
  }

  private async resolveEmailRecipients(dto: AdminBroadcastEmailDto) {
    const baseWhere = {
      accessStatus: { not: 'BLOCKED' as const },
    };

    if (dto.audience === 'SELECTED') {
      if (!dto.userIds?.length) {
        throw new BadRequestException('userIds required for SELECTED audience');
      }
      const rows = await this.prisma.user.findMany({
        where: {
          ...baseWhere,
          id: { in: dto.userIds },
          role: { in: ['INSTRUCTOR', 'USER'] },
        },
        select: { id: true, email: true, fullName: true },
      });
      const byId = new Map(rows.map((row) => [row.id, row]));
      return dto.userIds
        .map((id) => byId.get(id))
        .filter((row): row is (typeof rows)[number] => !!row);
    }

    if (dto.audience === 'INSTRUCTORS') {
      return this.prisma.user.findMany({
        where: { ...baseWhere, role: 'INSTRUCTOR' },
        select: { id: true, email: true, fullName: true },
        orderBy: { fullName: 'asc' },
      });
    }

    if (dto.audience === 'USERS') {
      return this.prisma.user.findMany({
        where: { ...baseWhere, role: 'USER' },
        select: { id: true, email: true, fullName: true },
        orderBy: { fullName: 'asc' },
      });
    }

    return this.prisma.user.findMany({
      where: { ...baseWhere, role: { in: ['INSTRUCTOR', 'USER'] } },
      select: { id: true, email: true, fullName: true },
      orderBy: { fullName: 'asc' },
    });
  }

  private async resolveSystemMessageRecipientIds(
    audience: BroadcastSystemMessageDto['audience'],
  ): Promise<string[]> {
    const baseWhere = {
      accessStatus: { not: 'BLOCKED' as const },
    };

    if (audience === 'INSTRUCTORS') {
      const rows = await this.prisma.user.findMany({
        where: { ...baseWhere, role: 'INSTRUCTOR' },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    }

    if (audience === 'USERS') {
      const rows = await this.prisma.user.findMany({
        where: { ...baseWhere, role: 'USER' },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    }

    const rows = await this.prisma.user.findMany({
      where: { ...baseWhere, role: { in: ['INSTRUCTOR', 'USER'] } },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async listSystemMessageBroadcasts() {
    const rows = await this.prisma.systemMessageBroadcast.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        title: true,
        body: true,
        audience: true,
        recipientCount: true,
        createdAt: true,
        updatedAt: true,
        admin: { select: { id: true, fullName: true } },
      },
    });

    return {
      items: rows.map((row) => ({
        id: row.id,
        title: row.title,
        body: row.body,
        audience: row.audience,
        recipientCount: row.recipientCount,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        adminFullName: row.admin.fullName,
      })),
    };
  }

  async broadcastSystemMessage(admin: AuthUser, dto: BroadcastSystemMessageDto) {
    const title = dto.title.trim();
    const body = dto.body.trim();
    if (!title || !body) {
      throw new BadRequestException('Title and body are required');
    }

    const recipientUserIds = await this.resolveSystemMessageRecipientIds(
      dto.audience,
    );
    if (recipientUserIds.length === 0) {
      throw new BadRequestException('No recipients match this audience');
    }

    const record = await this.prisma.systemMessageBroadcast.create({
      data: {
        title,
        body,
        audience: dto.audience,
        adminUserId: admin.userId,
        recipientCount: recipientUserIds.length,
      },
    });

    const broadcastId = record.id;
    const inboxPromise = this.chatClient.publishSystemBroadcast({
      broadcastId,
      title,
      body,
      recipientUserIds,
    });
    const notifyPromise = this.notifications.publishSystemMessage({
      broadcastId,
      title,
      body,
      adminUserId: admin.userId,
      recipientUserIds,
    });
    const [inboxResult] = await Promise.all([inboxPromise, notifyPromise]);

    const recipientCount =
      inboxResult && typeof inboxResult === 'object' && 'recipientCount' in inboxResult
        ? inboxResult.recipientCount
        : recipientUserIds.length;

    return { ok: true, recipientCount, id: broadcastId };
  }

  async updateSystemMessageBroadcast(
    id: string,
    dto: UpdateSystemMessageBroadcastDto,
  ) {
    const title = dto.title.trim();
    const body = dto.body.trim();
    if (!title || !body) {
      throw new BadRequestException('Title and body are required');
    }

    const existing = await this.prisma.systemMessageBroadcast.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('System message not found');
    }

    await this.prisma.systemMessageBroadcast.update({
      where: { id },
      data: { title, body },
    });

    await Promise.all([
      this.chatClient.reviseSystemBroadcast({ broadcastId: id, title, body }),
      this.notifications.reviseSystemMessage({ broadcastId: id, title, body }),
    ]);

    return { ok: true };
  }

  async deleteSystemMessageBroadcast(id: string) {
    const existing = await this.prisma.systemMessageBroadcast.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('System message not found');
    }

    await Promise.all([
      this.chatClient.deleteSystemBroadcast(id),
      this.notifications.deleteSystemMessage(id),
    ]);

    await this.prisma.systemMessageBroadcast.delete({ where: { id } });

    return { ok: true };
  }

  async updateUserAccess(userId: string, dto: UpdateUserAccessDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, deletedAt: true },
    });
    if (!existing) throw new NotFoundException('User not found');
    if (existing.deletedAt) {
      throw new BadRequestException('deleted user');
    }

    const accessStatus = dto.accessStatus;
    const isActive = accessStatus === 'ACTIVE';

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        accessStatus,
        accessSource: isActive ? (dto.accessSource ?? 'ADMIN') : null,
        accessGrantedAt: isActive ? new Date() : null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        accessStatus: true,
        accessSource: true,
        accessGrantedAt: true,
        createdAt: true,
      },
    });

    if (isActive) {
      void this.emailClient.sendAccessGranted({
        email: user.email,
        fullName: user.fullName,
      });
    }

    return { user };
  }

  private async createAdminUser(dto: AdminCreateDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const now = new Date();

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName?.trim() || 'Admin',
        passwordHash,
        role: 'ADMIN',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
        accessGrantedAt: now,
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

    return user;
  }
}
