import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { InstructorEntitlementsService } from './instructor-entitlements.service';
import { PlatformServicesService } from './platform-services.service';
import { MS_PER_DAY, paymentEntitlementReason } from './entitlement.util';

const d = (iso: string) => new Date(iso);

describe('InstructorEntitlementsService.grantFromPayment', () => {
  let service: InstructorEntitlementsService;

  const instructorId = 'instr-1';
  const serviceId = 'svc-featured';
  const paymentOrderId = 'order-1';

  const entitlementSelectShape = {
    id: 'ent-new',
    instructorId,
    serviceId,
    isFree: false,
    customPriceGel: 100,
    startsAt: d('2025-12-20T12:00:00.000Z'),
    expiresAt: d('2026-01-19T12:00:00.000Z'),
    reason: paymentEntitlementReason(paymentOrderId),
    revokedAt: null,
    source: 'PAYMENT' as const,
    grantedById: null,
    createdAt: d('2025-12-20T12:00:00.000Z'),
    updatedAt: d('2025-12-20T12:00:00.000Z'),
    service: {
      id: serviceId,
      slug: 'featured_placement',
      name: 'Featured',
      priceGel: 100,
      durationDays: 30,
      isActive: true,
    },
  };

  const mockTx = {
    $executeRaw: jest.fn().mockResolvedValue(1),
    instructorServiceEntitlement: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn().mockResolvedValue({ id: instructorId, role: 'INSTRUCTOR' }),
    },
  };

  const paymentInput = {
    instructorId,
    serviceId,
    paymentOrderId,
    paidAmountGel: 100,
    purchasedDurationDays: 30,
    purchasedServiceName: 'Featured',
    purchasedServiceSlug: 'featured_placement',
  };

  const mockPrisma = {
    $transaction: jest.fn((fn: (tx: typeof mockTx) => unknown) => fn(mockTx)),
    user: mockTx.user,
    instructorServiceEntitlement: mockTx.instructorServiceEntitlement,
  };

  const mockPlatformServices = {
    getById: jest.fn().mockResolvedValue({
      id: serviceId,
      durationDays: 30,
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstructorEntitlementsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PlatformServicesService, useValue: mockPlatformServices },
      ],
    }).compile();

    service = module.get(InstructorEntitlementsService);
  });

  it('returns existing entitlement for duplicate payment order (idempotent)', async () => {
    const existing = { ...entitlementSelectShape, id: 'ent-existing' };
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(existing);

    const result = await service.grantFromPayment(paymentInput);

    expect(result).toBe(existing);
    expect(mockTx.instructorServiceEntitlement.create).not.toHaveBeenCalled();
  });

  it('does not revoke existing rows on renewal', async () => {
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(null);
    mockTx.instructorServiceEntitlement.findMany.mockResolvedValue([
      {
        startsAt: d('2025-12-01T00:00:00.000Z'),
        expiresAt: d('2025-12-31T00:00:00.000Z'),
        revokedAt: null,
      },
    ]);
    mockTx.instructorServiceEntitlement.create.mockResolvedValue(
      entitlementSelectShape,
    );

    const confirmedAt = d('2025-12-20T12:00:00.000Z');
    await service.grantFromPayment(paymentInput, { confirmedAt });

    expect(mockTx.instructorServiceEntitlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startsAt: d('2025-12-31T00:00:00.000Z'),
          expiresAt: new Date(
            d('2025-12-31T00:00:00.000Z').getTime() + 30 * MS_PER_DAY,
          ),
          reason: paymentEntitlementReason(paymentOrderId),
        }),
      }),
    );
  });

  it('rejects payment grant when indefinite admin entitlement exists', async () => {
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(null);
    mockTx.instructorServiceEntitlement.findMany.mockResolvedValue([
      {
        startsAt: d('2025-12-01T00:00:00.000Z'),
        expiresAt: null,
        revokedAt: null,
      },
    ]);

    await expect(service.grantFromPayment(paymentInput)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('acquires advisory lock before stacking', async () => {
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(null);
    mockTx.instructorServiceEntitlement.findMany.mockResolvedValue([]);
    mockTx.instructorServiceEntitlement.create.mockResolvedValue(
      entitlementSelectShape,
    );

    await service.grantFromPayment(paymentInput);

    expect(mockTx.$executeRaw).toHaveBeenCalled();
    const lockOrder =
      mockTx.instructorServiceEntitlement.findMany.mock.invocationCallOrder[0];
    const rawOrder = mockTx.$executeRaw.mock.invocationCallOrder[0];
    expect(rawOrder).toBeLessThan(lockOrder);
  });

  it('uses purchased duration instead of live catalog duration', async () => {
    mockPlatformServices.getById.mockResolvedValue({ id: serviceId, durationDays: 60 });
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(null);
    mockTx.instructorServiceEntitlement.findMany.mockResolvedValue([]);
    mockTx.instructorServiceEntitlement.create.mockResolvedValue(
      entitlementSelectShape,
    );

    const confirmedAt = d('2025-12-20T12:00:00.000Z');
    await service.grantFromPayment(
      { ...paymentInput, purchasedDurationDays: 30 },
      { confirmedAt },
    );

    expect(mockPlatformServices.getById).not.toHaveBeenCalled();
    expect(mockTx.instructorServiceEntitlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          expiresAt: new Date(confirmedAt.getTime() + 30 * MS_PER_DAY),
          purchasedDurationDays: 30,
        }),
      }),
    );
  });

  it('stacks a second order after the first paid period (serialized)', async () => {
    const stackingRows: Array<{
      startsAt: Date;
      expiresAt: Date | null;
      revokedAt: Date | null;
    }> = [];

    mockTx.instructorServiceEntitlement.findFirst.mockImplementation(
      async ({ where }: { where: { reason?: string } }) => {
        if (where.reason === paymentEntitlementReason('order-2')) {
          return null;
        }
        return null;
      },
    );

    mockTx.instructorServiceEntitlement.findMany.mockImplementation(async () =>
      stackingRows.map((row) => ({ ...row })),
    );

    mockTx.instructorServiceEntitlement.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => {
        stackingRows.push({
          startsAt: data.startsAt as Date,
          expiresAt: data.expiresAt as Date,
          revokedAt: null,
        });
        return { id: `ent-${stackingRows.length}`, ...data };
      },
    );

    const firstStart = d('2025-12-01T00:00:00.000Z');
    await service.grantFromPayment(
      {
        ...paymentInput,
        paymentOrderId: 'order-1',
        purchasedDurationDays: 30,
      },
      { confirmedAt: firstStart },
    );

    const secondConfirm = d('2025-12-20T12:00:00.000Z');
    await service.grantFromPayment(
      {
        ...paymentInput,
        paymentOrderId: 'order-2',
        purchasedDurationDays: 30,
      },
      { confirmedAt: secondConfirm },
    );

    expect(stackingRows).toHaveLength(2);
    expect(stackingRows[1].startsAt).toEqual(d('2025-12-31T00:00:00.000Z'));
    expect(stackingRows[1].expiresAt).toEqual(
      new Date(d('2025-12-31T00:00:00.000Z').getTime() + 30 * MS_PER_DAY),
    );
  });

  it('does not block different instructor stacks', async () => {
    mockTx.instructorServiceEntitlement.findFirst.mockResolvedValue(null);
    mockTx.instructorServiceEntitlement.findMany.mockResolvedValue([]);
    mockTx.instructorServiceEntitlement.create.mockResolvedValue(
      entitlementSelectShape,
    );

    await service.grantFromPayment({
      ...paymentInput,
      instructorId: 'instr-a',
    });
    await service.grantFromPayment({
      ...paymentInput,
      instructorId: 'instr-b',
      paymentOrderId: 'order-b',
    });

    expect(mockTx.$executeRaw).toHaveBeenCalledTimes(2);
  });
});

describe('InstructorEntitlementsService.grant (admin)', () => {
  let service: InstructorEntitlementsService;

  const mockTx = {
    instructorServiceEntitlement: {
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    user: {
      findUnique: jest
        .fn()
        .mockResolvedValue({ id: 'instr-1', role: 'INSTRUCTOR' }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };

  const mockPrisma = {
    $transaction: jest.fn((fn: (tx: typeof mockTx) => unknown) => fn(mockTx)),
    user: mockTx.user,
  };

  const mockPlatformServices = {
    getById: jest.fn().mockResolvedValue({ id: 'svc-1' }),
  };

  const admin = {
    userId: 'admin-1',
    email: 'a@b.c',
    fullName: 'Admin',
    role: 'ADMIN' as const,
    accessStatus: 'ACTIVE' as const,
    accessSource: 'ADMIN' as const,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstructorEntitlementsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PlatformServicesService, useValue: mockPlatformServices },
      ],
    }).compile();
    service = module.get(InstructorEntitlementsService);
  });

  it('admin grant still revokes prior non-revoked rows for the same service', async () => {
    mockTx.instructorServiceEntitlement.create.mockResolvedValue({ id: 'new' });

    await service.grant(admin, 'instr-1', { serviceId: 'svc-1', isFree: true });

    expect(mockTx.instructorServiceEntitlement.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          instructorId: 'instr-1',
          serviceId: 'svc-1',
          revokedAt: null,
        }),
      }),
    );
  });

  it('computes expiresAt from durationDays', async () => {
    mockTx.instructorServiceEntitlement.create.mockResolvedValue({ id: 'new' });
    const startsAt = new Date('2026-01-01T00:00:00.000Z');

    await service.grant(admin, 'instr-1', {
      serviceId: 'svc-1',
      isFree: true,
      startsAt,
      durationDays: 30,
    });

    expect(mockTx.instructorServiceEntitlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          expiresAt: new Date('2026-01-31T00:00:00.000Z'),
          isFree: true,
        }),
      }),
    );
    expect(mockTx.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'instr-1',
          accessStatus: 'PENDING',
        }),
        data: expect.objectContaining({
          accessStatus: 'ACTIVE',
          accessSource: 'ADMIN',
        }),
      }),
    );
  });

  it('rejects durationDays together with expiresAt', async () => {
    await expect(
      service.grant(admin, 'instr-1', {
        serviceId: 'svc-1',
        isFree: true,
        durationDays: 30,
        expiresAt: new Date('2026-06-01T00:00:00.000Z'),
      }),
    ).rejects.toThrow(/expiresAt or durationDays/);
  });
});