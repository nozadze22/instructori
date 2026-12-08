import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BankDemoSessionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { BankDemoService } from './bank-demo.service';

describe('BankDemoService', () => {
  let service: BankDemoService;

  const instructorA = {
    userId: 'instr-a',
    email: 'a@test.com',
    fullName: 'A',
    role: 'INSTRUCTOR' as const,
    accessStatus: 'PENDING' as const,
    accessSource: null,
  };

  const instructorB = {
    ...instructorA,
    userId: 'instr-b',
    email: 'b@test.com',
  };

  type BankDemoPrismaMock = {
    user: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    bankDemoCheckoutSession: {
      count: jest.Mock;
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    bankDemoAccessAuditLog: {
      create: jest.Mock;
    };
    paymentOrder?: undefined;
    $transaction: jest.Mock;
  };

  const prisma: BankDemoPrismaMock = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    bankDemoCheckoutSession: {
      count: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    bankDemoAccessAuditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn((fn: (tx: BankDemoPrismaMock) => Promise<unknown>) =>
      fn(prisma),
    ),
  };

  const catalog = {
    getBySlug: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BankDemoService,
        { provide: PrismaService, useValue: prisma },
        { provide: PlatformServicesService, useValue: catalog },
      ],
    }).compile();

    service = moduleRef.get(BankDemoService);
  });

  it('rejects unauthorized instructor without demo flag', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: false });

    await expect(
      service.createSession(instructorA, { serviceSlug: 'featured_placement' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('authorized instructor can start a demo session', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: true });
    prisma.bankDemoCheckoutSession.count.mockResolvedValue(0);
    catalog.getBySlug.mockResolvedValue({
      id: 'svc-1',
      name: 'Featured',
      slug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      isActive: true,
    });
    prisma.bankDemoCheckoutSession.updateMany.mockResolvedValue({ count: 0 });
    prisma.bankDemoCheckoutSession.create.mockResolvedValue({
      id: 'sess-1',
      instructorId: instructorA.userId,
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      status: BankDemoSessionStatus.OPEN,
      completionSecret: 'token-1',
      expiresAt: new Date(Date.now() + 60_000),
      completedAt: null,
      createdAt: new Date(),
    });

    const result = await service.createSession(instructorA, {
      serviceSlug: 'featured_placement',
    });

    expect(result.session.id).toBe('sess-1');
    expect(result.completionToken).toEqual(
      prisma.bankDemoCheckoutSession.create.mock.calls[0][0].data
        .completionSecret,
    );
    expect(prisma.bankDemoCheckoutSession.create).toHaveBeenCalled();
    expect(prisma.paymentOrder).toBeUndefined();
  });

  it('another instructor cannot access the session', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: true });
    prisma.bankDemoCheckoutSession.findUnique.mockResolvedValue({
      id: 'sess-1',
      instructorId: instructorA.userId,
      status: BankDemoSessionStatus.OPEN,
      expiresAt: new Date(Date.now() + 60_000),
      completionSecret: 'token-1',
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      completedAt: null,
      createdAt: new Date(),
    });

    await expect(
      service.getSession('sess-1', instructorB),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('demo success does not touch payment orders or entitlements', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: true });
    const expiresAt = new Date(Date.now() + 60_000);
    prisma.bankDemoCheckoutSession.findUnique.mockResolvedValue({
      id: 'sess-1',
      instructorId: instructorA.userId,
      status: BankDemoSessionStatus.OPEN,
      expiresAt,
      completionSecret: 'token-1',
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      completedAt: null,
      createdAt: new Date(),
    });
    prisma.bankDemoCheckoutSession.update.mockResolvedValue({
      id: 'sess-1',
      status: BankDemoSessionStatus.DEMO_SUCCESS,
    });

    const result = await service.completeSession('sess-1', instructorA, {
      outcome: 'success',
      completionToken: 'token-1',
    });

    expect(result.status).toBe(BankDemoSessionStatus.DEMO_SUCCESS);
    expect(prisma.bankDemoCheckoutSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: BankDemoSessionStatus.DEMO_SUCCESS,
        }),
      }),
    );
  });

  it('demo failure only updates demo session status', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: true });
    prisma.bankDemoCheckoutSession.findUnique.mockResolvedValue({
      id: 'sess-1',
      instructorId: instructorA.userId,
      status: BankDemoSessionStatus.OPEN,
      expiresAt: new Date(Date.now() + 60_000),
      completionSecret: 'token-1',
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      completedAt: null,
      createdAt: new Date(),
    });
    prisma.bankDemoCheckoutSession.update.mockResolvedValue({
      id: 'sess-1',
      status: BankDemoSessionStatus.DEMO_FAILURE,
    });

    const result = await service.completeSession('sess-1', instructorA, {
      outcome: 'failure',
      completionToken: 'token-1',
    });

    expect(result.status).toBe(BankDemoSessionStatus.DEMO_FAILURE);
  });

  it('revoked demo access blocks new sessions', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: false });

    await expect(
      service.createSession(instructorA, { serviceSlug: 'featured_placement' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('disabling demo access expires open sessions', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: instructorA.userId });
    prisma.user.update.mockResolvedValue({
      id: instructorA.userId,
      email: 'a@test.com',
      fullName: 'A',
      role: 'INSTRUCTOR',
      accessStatus: 'PENDING',
      accessSource: null,
      accessGrantedAt: null,
      createdAt: new Date(),
      bankDemoAccessEnabled: false,
    });
    prisma.bankDemoAccessAuditLog.create.mockResolvedValue({ id: 'log-1' });
    prisma.bankDemoCheckoutSession.updateMany.mockResolvedValue({ count: 1 });

    await service.setBankDemoAccess('admin-1', instructorA.userId, false);

    expect(prisma.bankDemoCheckoutSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          instructorId: instructorA.userId,
          status: BankDemoSessionStatus.OPEN,
        },
        data: { status: BankDemoSessionStatus.EXPIRED },
      }),
    );
  });

  it('only one open session — create expires previous open sessions', async () => {
    prisma.user.findUnique.mockResolvedValue({ bankDemoAccessEnabled: true });
    prisma.bankDemoCheckoutSession.count.mockResolvedValue(0);
    catalog.getBySlug.mockResolvedValue({
      id: 'svc-1',
      name: 'Featured',
      slug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      isActive: true,
    });
    prisma.bankDemoCheckoutSession.create.mockResolvedValue({
      id: 'sess-2',
      instructorId: instructorA.userId,
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 49,
      durationDays: 30,
      status: BankDemoSessionStatus.OPEN,
      completionSecret: 'token-2',
      expiresAt: new Date(Date.now() + 60_000),
      completedAt: null,
      createdAt: new Date(),
    });

    await service.createSession(instructorA, { serviceSlug: 'featured_placement' });

    expect(prisma.bankDemoCheckoutSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          instructorId: instructorA.userId,
          status: BankDemoSessionStatus.OPEN,
        },
      }),
    );
  });

  it('ordinary instructor role check on eligibility', async () => {
    const result = await service.getEligibility({
      ...instructorA,
      role: 'USER',
    } as typeof instructorA & { role: 'USER' });
    expect(result.eligible).toBe(false);
  });
});