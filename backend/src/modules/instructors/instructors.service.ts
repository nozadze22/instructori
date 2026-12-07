import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { publicInstructorWhere } from '../auth/user-account-visibility';
import type { AuthUser } from '../auth/dto/auth-types';
import { ChatClientService } from '../chat-client/chat-client.service';
import { NotificationClientService } from '../notification-client/notification-client.service';
import type { InstructorCatalogSort } from './dto/instructor-catalog-query.dto';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PLATFORM_SERVICE_SLUGS } from '../platform-services/platform-service-slugs';
import { CreateInstructorMessageDto } from './dto/instructor.dto';

const instructorSelect = {
  id: true,
  fullName: true,
  email: true,
  createdAt: true,
  instructorCategories: true,
  profile: {
    select: {
      bio: true,
      phone: true,
      avatarUrl: true,
      city: true,
      workingHours: true,
      hourlyRate: true,
      packageDeal: true,
    },
  },
  _count: {
    select: {
      students: true,
    },
  },
  instructorVehicles: {
    select: {
      id: true,
      title: true,
      description: true,
      imageUrl: true,
      tag: true,
      images: {
        select: {
          id: true,
          imageUrl: true,
          sortOrder: true,
        },
        orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
      },
      sortOrder: true,
    },
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
  trainingSteps: {
    select: {
      id: true,
      title: true,
      description: true,
      sortOrder: true,
    },
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
  instructorCertificates: {
    select: {
      id: true,
      title: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
    },
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
};

@Injectable()
export class InstructorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationClient: NotificationClientService,
    private readonly chatClient: ChatClientService,
    private readonly entitlements: InstructorEntitlementsService,
  ) {}

  async listFeaturedTopRated(
    limit: number,
    options: { exposeContact: boolean },
  ) {
    const ranked = await this.prisma.instructorReview.groupBy({
      by: ['instructorId'],
      _avg: { rating: true },
      _count: { _all: true },
    });

    ranked.sort((left, right) => {
      const avgLeft = left._avg.rating ?? 0;
      const avgRight = right._avg.rating ?? 0;
      if (avgRight !== avgLeft) {
        return avgRight - avgLeft;
      }
      return right._count._all - left._count._all;
    });

    const summaryByInstructor = new Map(
      ranked.map((row) => [
        row.instructorId,
        {
          average:
            row._avg.rating != null
              ? Math.round(row._avg.rating * 100) / 100
              : 0,
          count: row._count._all,
        },
      ]),
    );

    const promotedIds =
      await this.entitlements.listInstructorIdsWithActiveAccess(
        PLATFORM_SERVICE_SLUGS.FEATURED_PLACEMENT,
      );

    const ratedIds = ranked
      .filter((row) => row._avg.rating != null)
      .map((row) => row.instructorId);

    const orderedIds: string[] = [];
    const seen = new Set<string>();

    for (const id of promotedIds) {
      if (orderedIds.length >= limit) break;
      if (seen.has(id)) continue;
      orderedIds.push(id);
      seen.add(id);
    }

    for (const id of ratedIds) {
      if (orderedIds.length >= limit) break;
      if (seen.has(id)) continue;
      orderedIds.push(id);
      seen.add(id);
    }

    if (orderedIds.length === 0) {
      return [];
    }

    const instructors = await this.prisma.user.findMany({
      where: publicInstructorWhere({ id: { in: orderedIds } }),
      select: {
        id: true,
        fullName: true,
        email: true,
        profile: {
          select: {
            avatarUrl: true,
            phone: true,
            city: true,
            bio: true,
          },
        },
      },
    });

    const byId = new Map(instructors.map((row) => [row.id, row]));

    return orderedIds
      .map((id) => {
        const instructor = byId.get(id);
        if (!instructor) return null;

        const summary = summaryByInstructor.get(id) ?? {
          average: 0,
          count: 0,
        };

        return {
          id: instructor.id,
          fullName: instructor.fullName,
          avatarUrl: instructor.profile?.avatarUrl ?? null,
          city: instructor.profile?.city ?? null,
          bio: instructor.profile?.bio ?? null,
          phone: options.exposeContact
            ? (instructor.profile?.phone ?? null)
            : null,
          email: options.exposeContact ? instructor.email : null,
          rating: {
            average: summary.average,
            count: summary.count,
          },
        };
      })
      .filter((row): row is NonNullable<typeof row> => row != null);
  }

  async listPublicCatalogPreview(
    limit: number,
    options: { exposeContact: boolean; sort?: InstructorCatalogSort },
  ) {
    const where = publicInstructorWhere();
    const sort = options.sort ?? 'rating';

    // Fetch a wider pool when sorting by rating so top-rated aren't cut by name order.
    const fetchTake =
      sort === 'rating' ? Math.max(limit * 5, 50) : limit;

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          createdAt: true,
          instructorCategories: true,
          profile: {
            select: {
              bio: true,
              phone: true,
              avatarUrl: true,
              city: true,
              workingHours: true,
              hourlyRate: true,
              packageDeal: true,
            },
          },
          _count: {
            select: {
              students: true,
            },
          },
        },
        orderBy:
          sort === 'newest'
            ? { createdAt: 'desc' }
            : sort === 'oldest'
              ? { createdAt: 'asc' }
              : { fullName: 'asc' },
        take: fetchTake,
      }),
    ]);

    const mapped = rows.map((instructor) => ({
      id: instructor.id,
      fullName: instructor.fullName,
      email: options.exposeContact ? instructor.email : null,
      createdAt: instructor.createdAt,
      instructorCategories: instructor.instructorCategories,
      bio: instructor.profile?.bio ?? null,
      phone: options.exposeContact
        ? (instructor.profile?.phone ?? null)
        : null,
      avatarUrl: instructor.profile?.avatarUrl ?? null,
      city: instructor.profile?.city ?? null,
      workingHours: instructor.profile?.workingHours ?? null,
      hourlyRate: instructor.profile?.hourlyRate ?? null,
      packageDeal: instructor.profile?.packageDeal ?? null,
      studentCount: instructor._count.students,
    }));

    const withRatings = await this.attachRatingSummaries(mapped);
    const sorted = this.sortCatalogItems(withRatings, sort).slice(0, limit);

    return {
      items: sorted,
      total,
      limit,
    };
  }

  async getPublicProfile(
    id: string,
    options: { exposeContact: boolean },
  ) {
    const instructor = await this.prisma.user.findFirst({
      where: publicInstructorWhere({ id }),
      select: {
        id: true,
        fullName: true,
        email: true,
        instructorCategories: true,
        profile: {
          select: {
            bio: true,
            phone: true,
            avatarUrl: true,
            city: true,
            workingHours: true,
            hourlyRate: true,
            packageDeal: true,
          },
        },
        trainingSteps: {
          select: {
            id: true,
            title: true,
            description: true,
            sortOrder: true,
          },
          orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
        },
        _count: {
          select: {
            students: true,
          },
        },
      },
    });

    if (!instructor) {
      throw new NotFoundException('Instructor not found');
    }

    return {
      id: instructor.id,
      fullName: instructor.fullName,
      email: options.exposeContact ? instructor.email : null,
      instructorCategories: instructor.instructorCategories,
      bio: instructor.profile?.bio ?? null,
      phone: options.exposeContact
        ? (instructor.profile?.phone ?? null)
        : null,
      avatarUrl: instructor.profile?.avatarUrl ?? null,
      city: instructor.profile?.city ?? null,
      workingHours: instructor.profile?.workingHours ?? null,
      hourlyRate: instructor.profile?.hourlyRate ?? null,
      packageDeal: instructor.profile?.packageDeal ?? null,
      studentCount: instructor._count.students,
      trainingSteps: instructor.trainingSteps,
    };
  }

  async listActive(sort: InstructorCatalogSort = 'rating') {
    const instructors = await this.prisma.user.findMany({
      where: publicInstructorWhere(),
      select: instructorSelect,
      orderBy:
        sort === 'newest'
          ? { createdAt: 'desc' }
          : sort === 'oldest'
            ? { createdAt: 'asc' }
            : { fullName: 'asc' },
    });

    const mapped = instructors.map((instructor) =>
      this.toInstructor(instructor, { exposeContact: true }),
    );
    const withRatings = await this.attachRatingSummaries(mapped);
    return this.sortCatalogItems(withRatings, sort);
  }

  async getActive(id: string) {
    const instructor = await this.prisma.user.findFirst({
      where: publicInstructorWhere({ id }),
      select: instructorSelect,
    });

    if (!instructor) {
      throw new NotFoundException('Instructor not found');
    }

    const mapped = this.toInstructor(instructor, { exposeContact: true });
    const [withRating] = await this.attachRatingSummaries([mapped]);
    return withRating ?? { ...mapped, rating: null };
  }

  async sendMessage(
    sender: AuthUser,
    instructorId: string,
    dto: CreateInstructorMessageDto,
  ) {
    if (sender.role !== 'USER') {
      throw new ForbiddenException('Only students can message instructors');
    }

    const instructor = await this.getActive(instructorId);
    const message = dto.message.trim();
    if (message.length < 2) {
      throw new BadRequestException('Message is too short');
    }

    const student = await this.prisma.user.findUnique({
      where: { id: sender.userId },
      select: { linkedInstructorId: true },
    });
    if (
      student?.linkedInstructorId &&
      student.linkedInstructorId !== instructor.id
    ) {
      throw new ConflictException('You are already linked to an instructor');
    }

    const existing = await this.prisma.instructorMessage.findFirst({
      where: {
        senderId: sender.userId,
        instructorId: instructor.id,
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
      select: { id: true, status: true },
      orderBy: { createdAt: 'desc' },
    });
    if (existing?.status === 'ACCEPTED') {
      throw new ConflictException(
        'Conversation already approved — use chat',
      );
    }
    if (existing?.status === 'PENDING') {
      throw new ConflictException('A request is already pending');
    }

    const created = await this.prisma.instructorMessage.create({
      data: {
        senderId: sender.userId,
        instructorId: instructor.id,
        message,
        status: 'PENDING',
      },
      select: this.messageSelect,
    });

    this.notificationClient.publishInstructorMessageCreated({
      messageId: created.id,
      instructorId: instructor.id,
      studentId: sender.userId,
      studentFullName: sender.fullName,
      messagePreview: message.slice(0, 240),
    });

    return this.toMessage(created);
  }

  async getConversationStatus(sender: AuthUser, instructorId: string) {
    if (sender.role !== 'USER') {
      throw new ForbiddenException('Only students can check conversation status');
    }

    await this.getActive(instructorId);

    const row = await this.prisma.instructorMessage.findFirst({
      where: {
        senderId: sender.userId,
        instructorId,
      },
      orderBy: { createdAt: 'desc' },
      select: { status: true },
    });

    return {
      status: row?.status ?? ('NONE' as const),
    };
  }

  async listMessages(instructor: AuthUser) {
    this.assertInstructor(instructor);

    const messages = await this.prisma.instructorMessage.findMany({
      where: { instructorId: instructor.userId },
      select: this.messageSelect,
      orderBy: { createdAt: 'desc' },
    });

    return messages.map((message) => this.toMessage(message));
  }

  async acceptMessage(instructor: AuthUser, messageId: string) {
    this.assertInstructor(instructor);
    const row = await this.findPendingMessage(instructor.userId, messageId);

    const student = await this.prisma.user.findUnique({
      where: { id: row.senderId },
      select: { id: true, fullName: true, role: true, linkedInstructorId: true },
    });
    if (!student || student.role !== 'USER') {
      throw new BadRequestException('Invalid student');
    }
    if (
      student.linkedInstructorId &&
      student.linkedInstructorId !== instructor.userId
    ) {
      throw new ConflictException('Student is already linked elsewhere');
    }

    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const message = await tx.instructorMessage.update({
        where: { id: row.id },
        data: {
          status: 'ACCEPTED',
          readAt: now,
          respondedAt: now,
        },
        select: this.messageSelect,
      });

      return message;
    });

    const instructorProfile = await this.prisma.user.findUnique({
      where: { id: instructor.userId },
      select: { fullName: true },
    });

    this.notificationClient.publishChatRequestAccepted({
      studentId: student.id,
      instructorId: instructor.userId,
      instructorFullName: instructorProfile?.fullName ?? 'ინსტრუქტორი',
    });

    this.chatClient.seedDirectMessage({
      senderId: student.id,
      recipientId: instructor.userId,
      body: row.message,
    });

    return this.toMessage(updated);
  }

  async rejectMessage(instructor: AuthUser, messageId: string) {
    this.assertInstructor(instructor);
    const row = await this.findPendingMessage(instructor.userId, messageId);
    const now = new Date();

    const updated = await this.prisma.instructorMessage.update({
      where: { id: row.id },
      data: {
        status: 'REJECTED',
        readAt: now,
        respondedAt: now,
      },
      select: this.messageSelect,
    });

    return this.toMessage(updated);
  }

  private async findPendingMessage(instructorId: string, messageId: string) {
    const row = await this.prisma.instructorMessage.findFirst({
      where: {
        id: messageId,
        instructorId,
        status: 'PENDING',
      },
      select: { id: true, senderId: true, message: true },
    });
    if (!row) {
      throw new NotFoundException('Pending request not found');
    }
    return row;
  }

  private assertInstructor(user: AuthUser) {
    if (user.role !== 'INSTRUCTOR') {
      throw new ForbiddenException('Only instructors can view these messages');
    }
  }

  private readonly messageSelect = {
    id: true,
    message: true,
    status: true,
    createdAt: true,
    readAt: true,
    respondedAt: true,
    sender: {
      select: {
        id: true,
        fullName: true,
        email: true,
        profile: {
          select: {
            phone: true,
            avatarUrl: true,
            city: true,
          },
        },
      },
    },
  } as const;

  private async attachRatingSummaries<T extends { id: string }>(
    items: T[],
  ): Promise<
    (T & {
      rating: { average: number; count: number } | null;
    })[]
  > {
    if (items.length === 0) return [];

    const ranked = await this.prisma.instructorReview.groupBy({
      by: ['instructorId'],
      where: { instructorId: { in: items.map((item) => item.id) } },
      _avg: { rating: true },
      _count: { _all: true },
    });

    const summaryByInstructor = new Map(
      ranked.map((row) => [
        row.instructorId,
        {
          average:
            row._avg.rating != null
              ? Math.round(row._avg.rating * 100) / 100
              : null,
          count: row._count._all,
        },
      ]),
    );

    return items.map((item) => {
      const summary = summaryByInstructor.get(item.id);
      return {
        ...item,
        rating:
          summary?.average != null
            ? { average: summary.average, count: summary.count }
            : null,
      };
    });
  }

  private sortCatalogItems<
    T extends {
      fullName: string;
      createdAt: Date | string;
      rating: { average: number; count: number } | null;
    },
  >(items: T[], sort: InstructorCatalogSort): T[] {
    const copy = [...items];

    if (sort === 'newest') {
      copy.sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      );
      return copy;
    }

    if (sort === 'oldest') {
      copy.sort(
        (left, right) =>
          new Date(left.createdAt).getTime() -
          new Date(right.createdAt).getTime(),
      );
      return copy;
    }

    copy.sort((left, right) => {
      const avgLeft = left.rating?.average ?? 0;
      const avgRight = right.rating?.average ?? 0;
      if (avgRight !== avgLeft) return avgRight - avgLeft;

      const countLeft = left.rating?.count ?? 0;
      const countRight = right.rating?.count ?? 0;
      if (countRight !== countLeft) return countRight - countLeft;

      return left.fullName.localeCompare(right.fullName, 'ka');
    });

    return copy;
  }

  private toInstructor(
    instructor: {
    id: string;
    fullName: string;
    email: string;
    createdAt: Date;
    instructorCategories: string[];
    profile: {
      bio: string | null;
      phone: string | null;
      avatarUrl: string | null;
      city: string | null;
      workingHours: string | null;
      hourlyRate: number | null;
      packageDeal: string | null;
    } | null;
    _count: { students: number };
    instructorVehicles: {
      id: string;
      title: string;
      description: string | null;
      imageUrl: string;
      tag: string | null;
      sortOrder: number;
      images: { id: string; imageUrl: string; sortOrder: number }[];
    }[];
    trainingSteps: {
      id: string;
      title: string;
      description: string;
      sortOrder: number;
    }[];
    instructorCertificates: {
      id: string;
      title: string;
      description: string | null;
      imageUrl: string;
      sortOrder: number;
    }[];
  },
    options: { exposeContact: boolean },
  ) {
    return {
      id: instructor.id,
      fullName: instructor.fullName,
      email: options.exposeContact ? instructor.email : null,
      createdAt: instructor.createdAt,
      instructorCategories: instructor.instructorCategories,
      bio: instructor.profile?.bio ?? null,
      phone: options.exposeContact
        ? (instructor.profile?.phone ?? null)
        : null,
      avatarUrl: instructor.profile?.avatarUrl ?? null,
      city: instructor.profile?.city ?? null,
      workingHours: instructor.profile?.workingHours ?? null,
      hourlyRate: instructor.profile?.hourlyRate ?? null,
      packageDeal: instructor.profile?.packageDeal ?? null,
      studentCount: instructor._count.students,
      vehicles: instructor.instructorVehicles.map((vehicle) => ({
        id: vehicle.id,
        title: vehicle.title,
        description: vehicle.description,
        imageUrl: vehicle.imageUrl,
        tag: vehicle.tag,
        sortOrder: vehicle.sortOrder,
        images: vehicle.images,
      })),
      trainingSteps: instructor.trainingSteps,
      certificates: instructor.instructorCertificates,
    };
  }

  private toMessage(message: {
    id: string;
    message: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    createdAt: Date;
    readAt: Date | null;
    respondedAt: Date | null;
    sender: {
      id: string;
      fullName: string;
      email: string;
      profile: {
        phone: string | null;
        avatarUrl: string | null;
        city: string | null;
      } | null;
    };
  }) {
    return {
      id: message.id,
      message: message.message,
      status: message.status,
      createdAt: message.createdAt,
      readAt: message.readAt,
      respondedAt: message.respondedAt,
      sender: {
        id: message.sender.id,
        fullName: message.sender.fullName,
        email: message.sender.email,
        phone: message.sender.profile?.phone ?? null,
        avatarUrl: message.sender.profile?.avatarUrl ?? null,
        city: message.sender.profile?.city ?? null,
      },
    };
  }
}
