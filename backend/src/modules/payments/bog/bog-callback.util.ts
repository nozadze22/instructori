import { createVerify } from 'crypto';

export function verifyBogCallbackSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  publicKeyPem: string,
): boolean {
  if (!signatureHeader?.trim() || !publicKeyPem.trim()) {
    return false;
  }

  const verifier = createVerify('RSA-SHA256');
  verifier.update(rawBody);
  verifier.end();
  return verifier.verify(publicKeyPem, signatureHeader, 'base64');
}

/** Best-effort parse of BOG order_payment callback. */
export function parseBogPaymentCallback(payload: unknown): {
  bogOrderId: string | null;
  externalOrderId: string | null;
  paymentStatus: string | null;
  isPaid: boolean;
} {
  if (!payload || typeof payload !== 'object') {
    return {
      bogOrderId: null,
      externalOrderId: null,
      paymentStatus: null,
      isPaid: false,
    };
  }

  const root = payload as Record<string, unknown>;
  const body =
    root.body && typeof root.body === 'object'
      ? (root.body as Record<string, unknown>)
      : root;

  const bogOrderId = pickString(body, ['order_id', 'id']);
  const externalOrderId = pickString(body, [
    'external_order_id',
    'merchant_order_id',
  ]);
  // BOG docs: order_status is { key, value }; also accept flat string for tests/legacy.
  const paymentStatus =
    pickStatus(body, ['order_status', 'payment_status', 'status']) ??
    pickString(body, ['order_status', 'payment_status', 'status']);

  const normalized = paymentStatus?.toLowerCase() ?? '';
  const isPaid =
    normalized === 'completed' ||
    normalized === 'success' ||
    normalized === 'succeeded' ||
    normalized === 'paid' ||
    normalized === 'approved';

  return { bogOrderId, externalOrderId, paymentStatus, isPaid };
}

/** Reads BOG status objects (`{ key: "completed" }`) or plain strings. */
function pickStatus(
  body: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = body[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = value as Record<string, unknown>;
      if (typeof nested.key === 'string' && nested.key.trim()) {
        return nested.key.trim();
      }
    }
  }
  return null;
}

/** GET /payments/v1/receipt/:order_id — when callback did not arrive. */
export function parseBogReceipt(receipt: Record<string, unknown>): {
  bogOrderId: string | null;
  paymentStatus: string | null;
  isPaid: boolean;
} {
  return parseBogPaymentCallback({
    order_id: receipt.order_id,
    external_order_id: receipt.external_order_id,
    order_status: receipt.order_status,
  });
}

function pickString(
  body: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = body[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return null;
}