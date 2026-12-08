import { Prisma } from '@prisma/client';

type TxWithRaw = {
  $executeRaw: (
    query: TemplateStringsArray | ReturnType<typeof Prisma.sql>,
    ...values: unknown[]
  ) => Promise<number>;
};

/**
 * Serializes paid entitlement stacking for one instructor + service pair.
 *
 * Lock order (always consistent, avoids deadlocks):
 * 1. PaymentOrder row `FOR UPDATE` (caller: PaymentsService.fulfillPaidOrder)
 * 2. pg_advisory_xact_lock (this helper, before read/compute/create)
 *
 * The advisory lock is transaction-scoped and does not block other
 * instructor/service pairs. Different orders for the same pair queue here.
 */
export async function lockInstructorServicePaymentStack(
  tx: TxWithRaw,
  instructorId: string,
  serviceId: string,
): Promise<void> {
  await tx.$executeRaw(
    Prisma.sql`
      SELECT pg_advisory_xact_lock(
        hashtext(${`instructor:${instructorId}`}),
        hashtext(${`service:${serviceId}`})
      )
    `,
  );
}