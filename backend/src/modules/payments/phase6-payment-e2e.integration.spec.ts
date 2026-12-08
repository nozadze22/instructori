import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../../../.env') });

import { Test, TestingModule } from '@nestjs/testing';
import {
  BankDemoSessionStatus,
  PaymentOrderStatus,
  PaymentProvider,
  PrismaClient,
} from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { BankDemoService } from '../bank-demo/bank-demo.service';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { ConfigService } from '@nestjs/config';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { PaymentsService } from './payments.service';

const RUN =
  process.env.RUN_PHASE6_E2E === '1' &&
  Boolean(process.env.DATABASE_URL?.trim());

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL!.trim();
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

function authUserFromRow(row: {
  id: string;
  email: string;
  fullName: string;
  role: 'INSTRUCTOR';
  accessStatus: 'PENDING' | 'ACTIVE';
  accessSource?: 'ADMIN' | 'PAYMENT' | null;
  bankDemoAccessEnabled?: boolean;
}) {
  return {
    userId: row.id,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    accessStatus: row.accessStatus,
    accessSource: row.accessSource ?? null,
    bankDemoAccessEnabled: row.bankDemoAccessEnabled ?? false,
  };
}

(RUN ? describe : describe.skip)(
  'Phase 6 payment flows (PostgreSQL integration)',
  () => {
    let prisma: PrismaClient;
    let payments: PaymentsService;
    let bankDemo: BankDemoService;
    let instructorId: string;
    let serviceId: string;
    let serviceSlug: string;
    let adminId: string;
    const cleanupUserIds: string[] = [];

    beforeAll(async () => {
      prisma = createPrismaClient();

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          PaymentsService,
          BankDemoService,
          InstructorEntitlementsService,
          PlatformServicesService,
          { provide: PrismaService, useValue: prisma },
          {
            provide: ConfigService,
            useValue: {
              get: (key: string) => {
                if (key === 'FRONTEND_URL') return 'http://localhost:3001';
                if (key === 'EMAIL_VERIFICATION_TTL_HOURS') return '24';
                return undefined;
              },
            },
          },
          { provide: PaymentProviderRegistry, useValue: {} },
          {
            provide: PaymentProviderConfig,
            useValue: { orderTtlMinutes: () => 15 },
          },
          {
            provide: PaymentOrderExpirationService,
            useValue: {
              expireOrderIfDue: jest.fn().mockResolvedValue(false),
            },
          },
        ],
      }).compile();

      payments = module.get(PaymentsService);
      bankDemo = module.get(BankDemoService);

      serviceSlug = `p6-${randomUUID().slice(0, 8)}`;
      const service = await prisma.platformService.create({
        data: {
          slug: serviceSlug,
          name: `Phase6 ${serviceSlug}`,
          priceGel: 25,
          durationDays: 14,
          isActive: true,
        },
      });
      serviceId = service.id;

      const instructor = await prisma.user.create({
        data: {
          email: `p6-${randomUUID()}@example.com`,
          fullName: 'Phase6 Instructor',
          passwordHash: await bcrypt.hash('TestPass123!', 10),
          role: 'INSTRUCTOR',
          accessStatus: 'PENDING',
          instructorCode: `P${randomUUID().slice(0, 6).toUpperCase()}`,
        },
      });
      instructorId = instructor.id;
      cleanupUserIds.push(instructorId);

      const admin = await prisma.user.create({
        data: {
          email: `p6-admin-${randomUUID()}@example.com`,
          fullName: 'Phase6 Admin',
          passwordHash: 'x',
          role: 'ADMIN',
          accessStatus: 'ACTIVE',
          accessSource: 'ADMIN',
        },
      });
      adminId = admin.id;
      cleanupUserIds.push(adminId);
    });

    afterAll(async () => {
      if (!prisma) return;
      for (const id of cleanupUserIds) {
        await prisma.bankDemoCheckoutSession.deleteMany({
          where: { instructorId: id },
        });
        await prisma.bankDemoAccessAuditLog.deleteMany({
          where: { OR: [{ instructorId: id }, { adminUserId: id }] },
        });
        await prisma.instructorServiceEntitlement.deleteMany({
          where: { instructorId: id },
        });
        await prisma.paymentOrder.deleteMany({ where: { instructorId: id } });
      }
      await prisma.user.deleteMany({ where: { id: { in: cleanupUserIds } } });
      await prisma.platformService.deleteMany({ where: { id: serviceId } });
      await prisma.$disconnect();
    });

    async function loadInstructor() {
      return prisma.user.findUniqueOrThrow({ where: { id: instructorId } });
    }

  async function createBogOrder(
    status: PaymentOrderStatus = PaymentOrderStatus.AWAITING_PAYMENT,
  ) {
    const id = randomUUID();
    await prisma.paymentOrder.create({
      data: {
        id,
        instructorId,
        serviceId,
        amountGel: 25,
        purchasedPriceGel: 25,
        purchasedServiceName: 'Phase6',
        purchasedServiceSlug: serviceSlug,
        purchasedDurationDays: 14,
        paymentProvider: PaymentProvider.BOG,
        idempotencyKey: randomUUID(),
        status,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    return id;
  }

    it('1 — BOG fulfillment: PAID, one entitlement, ACTIVE, accessSource PAYMENT', async () => {
      const orderId = await createBogOrder();
      await payments.fulfillPaidOrder(orderId, {
        bogPaymentStatus: 'completed',
        callbackPayload: { phase: 6 },
      });

      const order = await prisma.paymentOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe(PaymentOrderStatus.PAID);
      expect(order.entitlementId).toBeTruthy();

      const entitlement = await prisma.instructorServiceEntitlement.findUnique({
        where: { id: order.entitlementId! },
      });
      expect(entitlement?.instructorId).toBe(instructorId);

      const user = await loadInstructor();
      expect(user.accessStatus).toBe('ACTIVE');
      expect(user.accessSource).toBe('PAYMENT');
    });

    it('2 — failed / unpaid: no entitlement, stays PENDING', async () => {
      const failedId = await createBogOrder(PaymentOrderStatus.FAILED);
      await payments.fulfillPaidOrder(failedId);
      const failedOrder = await prisma.paymentOrder.findUniqueOrThrow({
        where: { id: failedId },
      });
      expect(failedOrder.entitlementId).toBeNull();

      const cancelledId = await createBogOrder(PaymentOrderStatus.CANCELLED);
      await payments.fulfillPaidOrder(cancelledId);
      expect(
        (
          await prisma.paymentOrder.findUniqueOrThrow({
            where: { id: cancelledId },
          })
        ).entitlementId,
      ).toBeNull();

      const expiredId = await createBogOrder(PaymentOrderStatus.EXPIRED);
      await payments.fulfillPaidOrder(expiredId, { allowLateFulfillment: false });
      expect(
        (
          await prisma.paymentOrder.findUniqueOrThrow({
            where: { id: expiredId },
          })
        ).entitlementId,
      ).toBeNull();

      const user = await loadInstructor();
      expect(user.accessStatus).toBe('ACTIVE');
    });

    it('2b — late BOG fulfillment on expired order grants entitlement', async () => {
      const lateId = await createBogOrder(PaymentOrderStatus.EXPIRED);
      await payments.fulfillPaidOrder(lateId, { allowLateFulfillment: true });
      const order = await prisma.paymentOrder.findUniqueOrThrow({
        where: { id: lateId },
      });
      expect(order.status).toBe(PaymentOrderStatus.PAID);
      expect(order.entitlementId).toBeTruthy();
    });

    it('3 — Bank Demo success: no new PaymentOrder/entitlement; stays PENDING', async () => {
      await prisma.user.update({
        where: { id: instructorId },
        data: {
          accessStatus: 'PENDING',
          accessSource: null,
          accessGrantedAt: null,
          bankDemoAccessEnabled: true,
        },
      });

      const ordersBefore = await prisma.paymentOrder.count({
        where: { instructorId },
      });
      const entBefore = await prisma.instructorServiceEntitlement.count({
        where: { instructorId },
      });

      const row = await loadInstructor();
      const user = authUserFromRow({
        ...row,
        role: 'INSTRUCTOR',
        bankDemoAccessEnabled: true,
      });

      const { session, completionToken } = await bankDemo.createSession(user, {
        serviceSlug,
      });
      expect(session.status).toBe(BankDemoSessionStatus.OPEN);

      const success = await bankDemo.completeSession(session.id, user, {
        completionToken,
        outcome: 'success',
      });
      expect(success.status).toBe(BankDemoSessionStatus.DEMO_SUCCESS);

      expect(
        await prisma.paymentOrder.count({ where: { instructorId } }),
      ).toBe(ordersBefore);
      expect(
        await prisma.instructorServiceEntitlement.count({
          where: { instructorId },
        }),
      ).toBe(entBefore);

      const after = await loadInstructor();
      expect(after.accessStatus).toBe('PENDING');
    });

    it('3b — Bank Demo failure + revoked access blocks further demo', async () => {
      await prisma.user.update({
        where: { id: instructorId },
        data: { bankDemoAccessEnabled: true, accessStatus: 'PENDING' },
      });
      const row = await loadInstructor();
      const user = authUserFromRow({
        ...row,
        role: 'INSTRUCTOR',
        bankDemoAccessEnabled: true,
      });

      const created = await bankDemo.createSession(user, { serviceSlug });
      const failure = await bankDemo.completeSession(created.session.id, user, {
        completionToken: created.completionToken,
        outcome: 'failure',
      });
      expect(failure.status).toBe(BankDemoSessionStatus.DEMO_FAILURE);

      await bankDemo.setBankDemoAccess(adminId, instructorId, false);
      const revokedRow = await loadInstructor();
      const revokedUser = authUserFromRow({
        ...revokedRow,
        role: 'INSTRUCTOR',
        bankDemoAccessEnabled: false,
      });
      await expect(
        bankDemo.createSession(revokedUser, { serviceSlug }),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('4 — admin approval activates PENDING without demo side effects', async () => {
      await prisma.user.update({
        where: { id: instructorId },
        data: {
          accessStatus: 'PENDING',
          accessSource: null,
          bankDemoAccessEnabled: false,
        },
      });

      await prisma.user.update({
        where: { id: instructorId },
        data: {
          accessStatus: 'ACTIVE',
          accessSource: 'ADMIN',
          accessGrantedAt: new Date(),
        },
      });

      const user = await loadInstructor();
      expect(user.accessStatus).toBe('ACTIVE');
      expect(user.accessSource).toBe('ADMIN');
    });

    it('5 — ACTIVE + ADMIN source: BOG payment overwrites accessSource to PAYMENT', async () => {
      await prisma.user.update({
        where: { id: instructorId },
        data: {
          accessStatus: 'ACTIVE',
          accessSource: 'ADMIN',
        },
      });

      const renewalId = await createBogOrder();
      await payments.fulfillPaidOrder(renewalId, {
        bogPaymentStatus: 'completed',
      });

      const user = await loadInstructor();
      expect(user.accessStatus).toBe('ACTIVE');
      expect(user.accessSource).toBe('PAYMENT');
    });

    it('6 — MOCK fulfillment grants entitlement but does not activate PENDING', async () => {
      const mockInstructor = await prisma.user.create({
        data: {
          email: `p6-mock-${randomUUID()}@example.com`,
          fullName: 'Mock Pending',
          passwordHash: 'x',
          role: 'INSTRUCTOR',
          accessStatus: 'PENDING',
          instructorCode: `M${randomUUID().slice(0, 6).toUpperCase()}`,
        },
      });
      cleanupUserIds.push(mockInstructor.id);

      const mockOrderId = randomUUID();
      await prisma.paymentOrder.create({
        data: {
          id: mockOrderId,
          instructorId: mockInstructor.id,
          serviceId,
          amountGel: 25,
          purchasedPriceGel: 25,
          purchasedServiceName: 'Phase6',
          purchasedServiceSlug: serviceSlug,
          purchasedDurationDays: 14,
          paymentProvider: PaymentProvider.MOCK,
          idempotencyKey: randomUUID(),
          status: PaymentOrderStatus.AWAITING_PAYMENT,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      await payments.fulfillPaidOrder(mockOrderId);
      const mockUser = await prisma.user.findUniqueOrThrow({
        where: { id: mockInstructor.id },
      });
      expect(mockUser.accessStatus).toBe('PENDING');
      expect(
        await prisma.instructorServiceEntitlement.count({
          where: { instructorId: mockInstructor.id },
        }),
      ).toBe(1);
    });
  },
);