import { config } from 'dotenv';
import { resolve } from 'path';
import { ConfigService } from '@nestjs/config';

config({ path: resolve(__dirname, '../../../.env') });
import { Test, TestingModule } from '@nestjs/testing';
import {
  PaymentOrderStatus,
  PaymentProvider,
  PrismaClient,
} from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { PaymentsService } from './payments.service';

const RUN_PG =
  process.env.RUN_PG_INTEGRATION === '1' &&
  Boolean(process.env.DATABASE_URL?.trim());

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL!.trim();
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

(RUN_PG ? describe : describe.skip)(
  'Payment entitlement stacking (PostgreSQL)',
  () => {
    let prismaA: PrismaClient;
    let prismaB: PrismaClient;
    let serviceA: PaymentsService;
    let serviceB: PaymentsService;
    let instructorId: string;
    let serviceId: string;
    let slug: string;

    beforeAll(async () => {
      prismaA = createPrismaClient();
      prismaB = createPrismaClient();

      const buildService = async (prisma: PrismaClient) => {
        const module: TestingModule = await Test.createTestingModule({
          providers: [
            PaymentsService,
            InstructorEntitlementsService,
            PlatformServicesService,
            {
              provide: PrismaService,
              useValue: prisma,
            },
            {
              provide: ConfigService,
              useValue: { get: jest.fn() },
            },
            {
              provide: PaymentProviderRegistry,
              useValue: {},
            },
            {
              provide: PaymentProviderConfig,
              useValue: { orderTtlMinutes: () => 15 },
            },
            {
              provide: PaymentOrderExpirationService,
              useValue: { expireOrderIfDue: jest.fn() },
            },
          ],
        }).compile();
        return module.get(PaymentsService);
      };

      serviceA = await buildService(prismaA);
      serviceB = await buildService(prismaB);

      slug = `itest-stack-${randomUUID().slice(0, 8)}`;
      const service = await prismaA.platformService.create({
        data: {
          slug,
          name: `ITest Stack ${slug}`,
          priceGel: 10,
          durationDays: 7,
          isActive: true,
        },
      });
      serviceId = service.id;

      const instructor = await prismaA.user.create({
        data: {
          email: `itest-${randomUUID()}@example.com`,
          fullName: 'ITest Instructor',
          passwordHash: 'test',
          role: 'INSTRUCTOR',
          accessStatus: 'PENDING',
          instructorCode: `T${randomUUID().slice(0, 6).toUpperCase()}`,
        },
      });
      instructorId = instructor.id;
    });

    afterAll(async () => {
      if (!prismaA) return;
      await prismaA.instructorServiceEntitlement.deleteMany({
        where: { instructorId },
      });
      await prismaA.paymentOrder.deleteMany({ where: { instructorId } });
      await prismaA.user.deleteMany({ where: { id: instructorId } });
      await prismaA.platformService.deleteMany({ where: { id: serviceId } });
      await prismaA.$disconnect();
      await prismaB.$disconnect();
    });

    async function createOpenOrder() {
      const id = randomUUID();
      await prismaA.paymentOrder.create({
        data: {
          id,
          instructorId,
          serviceId,
          status: PaymentOrderStatus.AWAITING_PAYMENT,
          paymentProvider: PaymentProvider.BOG,
          amountGel: 10,
          purchasedServiceName: 'ITest',
          purchasedServiceSlug: slug,
          purchasedPriceGel: 10,
          purchasedDurationDays: 7,
          idempotencyKey: randomUUID(),
          expiresAt: new Date('2099-01-01T00:00:00.000Z'),
        },
      });
      return id;
    }

    it('stacks concurrent fulfillments for same instructor+service without overlap', async () => {
      const order1 = await createOpenOrder();
      const order2 = await createOpenOrder();

      await Promise.all([
        serviceA.fulfillPaidOrder(order1, { allowLateFulfillment: true }),
        serviceB.fulfillPaidOrder(order2, { allowLateFulfillment: true }),
      ]);

      const entitlements = await prismaA.instructorServiceEntitlement.findMany({
        where: {
          instructorId,
          serviceId,
          source: 'PAYMENT',
          revokedAt: null,
        },
        orderBy: { startsAt: 'asc' },
      });

      expect(entitlements.length).toBe(2);

      const [first, second] = entitlements;
      expect(first.expiresAt).not.toBeNull();
      expect(second.startsAt.getTime()).toBe(first.expiresAt!.getTime());
      expect(second.expiresAt!.getTime()).toBeGreaterThan(
        second.startsAt.getTime(),
      );

      const orders = await prismaA.paymentOrder.findMany({
        where: { id: { in: [order1, order2] } },
      });
      expect(orders.every((o) => o.status === PaymentOrderStatus.PAID)).toBe(
        true,
      );
      expect(new Set(orders.map((o) => o.entitlementId)).size).toBe(2);
    });

    it('does not block different instructors on the same service', async () => {
      const other = await prismaA.user.create({
        data: {
          email: `itest-${randomUUID()}@example.com`,
          fullName: 'Other',
          passwordHash: 'test',
          role: 'INSTRUCTOR',
          accessStatus: 'PENDING',
          instructorCode: `O${randomUUID().slice(0, 6).toUpperCase()}`,
        },
      });

      const makeOrder = async (instrId: string) => {
        const id = randomUUID();
        await prismaA.paymentOrder.create({
          data: {
            id,
            instructorId: instrId,
            serviceId,
            status: PaymentOrderStatus.AWAITING_PAYMENT,
            paymentProvider: PaymentProvider.BOG,
            amountGel: 10,
            purchasedServiceName: 'ITest',
            purchasedServiceSlug: slug,
            purchasedPriceGel: 10,
            purchasedDurationDays: 7,
            idempotencyKey: randomUUID(),
            expiresAt: new Date('2099-01-01T00:00:00.000Z'),
          },
        });
        return id;
      };

      const o1 = await makeOrder(instructorId);
      const o2 = await makeOrder(other.id);

      const started = Date.now();
      await Promise.all([
        serviceA.fulfillPaidOrder(o1, { allowLateFulfillment: true }),
        serviceB.fulfillPaidOrder(o2, { allowLateFulfillment: true }),
      ]);
      const elapsed = Date.now() - started;

      expect(elapsed).toBeLessThan(15_000);

      await prismaA.instructorServiceEntitlement.deleteMany({
        where: { instructorId: other.id },
      });
      await prismaA.paymentOrder.deleteMany({ where: { instructorId: other.id } });
      await prismaA.user.delete({ where: { id: other.id } });
    });
  },
);