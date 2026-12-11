import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const TOKEN_URL =
  'https://oauth2.bog.ge/auth/realms/bog/protocol/openid-connect/token';
const ORDERS_URL = 'https://api.bog.ge/payments/v1/ecommerce/orders';
const ORDERS_CARDS_URL = 'https://api.bog.ge/payments/v1/orders';

type CachedToken = { value: string; expiresAtMs: number };

export type BogCreateOrderInput = {
  externalOrderId: string;
  amountGel: number;
  productId: string;
  productName: string;
  callbackUrl: string;
  successUrl: string;
  failUrl: string;
  /** BOG save_card: subscription = offline auto-charge; recurrent = user may reconfirm. */
  saveCard?: 'subscription' | 'recurrent';
};

export type BogCreateOrderResult = {
  bogOrderId: string;
  redirectUrl: string;
};

export type BogSubscribeResult = {
  bogOrderId: string;
};

@Injectable()
export class BogPaymentsClient {
  private readonly logger = new Logger(BogPaymentsClient.name);
  private cachedToken: CachedToken | null = null;

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.clientId() && this.clientSecret());
  }

  async createOrder(input: BogCreateOrderInput): Promise<BogCreateOrderResult> {
    const token = await this.getAccessToken();
    const body: Record<string, unknown> = {
      callback_url: input.callbackUrl,
      external_order_id: input.externalOrderId,
      purchase_units: {
        currency: 'GEL',
        total_amount: input.amountGel,
        basket: [
          {
            quantity: 1,
            unit_price: input.amountGel,
            product_id: input.productId.slice(0, 64),
            description: input.productName.slice(0, 255),
          },
        ],
      },
      redirect_urls: {
        success: input.successUrl,
        fail: input.failUrl,
      },
    };
    if (input.saveCard) {
      body.save_card = input.saveCard;
    }

    const response = await fetch(ORDERS_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'ka',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    if (!response.ok) {
      this.logger.warn(`BOG create order failed: ${response.status} ${text}`);
      throw new Error(`BOG order failed (${response.status})`);
    }

    const parsed = JSON.parse(text) as {
      id?: string;
      _links?: { redirect?: { href?: string } };
    };

    const bogOrderId = parsed.id?.trim();
    const redirectUrl = parsed._links?.redirect?.href?.trim();
    if (!bogOrderId || !redirectUrl) {
      throw new Error('BOG order response missing id or redirect link');
    }

    return { bogOrderId, redirectUrl };
  }

  /**
   * Registers the order for automatic (offline) card saving before redirect.
   * BOG docs: PUT /payments/v1/orders/:id/subscriptions (not /cards).
   * Non-fatal if merchant has not enabled the feature — we still proceed.
   * @see https://api.bog.ge/docs/en/payments/saved-card/offline
   */
  async registerCardForRecurring(bogOrderId: string): Promise<boolean> {
    const token = await this.getAccessToken();
    const url = `${ORDERS_CARDS_URL}/${encodeURIComponent(bogOrderId)}/subscriptions`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (response.status === 202 || response.ok) {
      return true;
    }
    const text = await response.text();
    this.logger.warn(
      `BOG register subscription card failed: ${response.status} ${text.slice(0, 300)}`,
    );
    return false;
  }

  /**
   * Offline automatic charge using parent order where save_card=subscription succeeded.
   * @see https://api.bog.ge/docs/en/payments/saved-card/offline-payment
   */
  async subscribeCharge(input: {
    parentBogOrderId: string;
    externalOrderId: string;
    callbackUrl: string;
    /** Stable key for BOG + local retry dedupe (UUID v4 or deterministic string). */
    idempotencyKey?: string;
  }): Promise<BogSubscribeResult> {
    const token = await this.getAccessToken();
    const url = `${ORDERS_URL}/${encodeURIComponent(input.parentBogOrderId)}/subscribe`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    if (input.idempotencyKey?.trim()) {
      headers['Idempotency-Key'] = input.idempotencyKey.trim();
    }
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        callback_url: input.callbackUrl,
        external_order_id: input.externalOrderId,
      }),
    });
    const text = await response.text();
    if (!response.ok) {
      this.logger.warn(`BOG subscribe failed: ${response.status} ${text}`);
      throw new Error(`BOG subscribe failed (${response.status}): ${text.slice(0, 200)}`);
    }
    const parsed = JSON.parse(text) as { id?: string };
    const bogOrderId = parsed.id?.trim();
    if (!bogOrderId) {
      throw new Error('BOG subscribe response missing id');
    }
    return { bogOrderId };
  }

  /**
   * Removes a previously saved card tied to a parent order.
   * @see https://api.bog.ge/docs/en/payments/saved-card/delete
   */
  async deleteSavedCard(bogOrderId: string): Promise<boolean> {
    const token = await this.getAccessToken();
    const url = `https://api.bog.ge/payments/v1/charges/card/${encodeURIComponent(bogOrderId)}`;
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (response.status === 202 || response.ok) {
      return true;
    }
    const text = await response.text();
    this.logger.warn(
      `BOG delete saved card failed: ${response.status} ${text.slice(0, 300)}`,
    );
    return false;
  }

  async getReceipt(bogOrderId: string): Promise<Record<string, unknown>> {
    const token = await this.getAccessToken();
    const url = `https://api.bog.ge/payments/v1/receipt/${encodeURIComponent(bogOrderId)}`;
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`BOG receipt failed (${response.status}): ${text}`);
    }
    return JSON.parse(text) as Record<string, unknown>;
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAtMs > now + 30_000) {
      return this.cachedToken.value;
    }

    const clientId = this.clientId();
    const clientSecret = this.clientSecret();
    if (!clientId || !clientSecret) {
      throw new Error('BOG credentials are not configured');
    }

    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`BOG auth failed (${response.status})`);
    }

    const parsed = JSON.parse(text) as {
      access_token?: string;
      expires_in?: number;
    };
    const value = parsed.access_token?.trim();
    if (!value) {
      throw new Error('BOG auth returned no access_token');
    }

    const expiresInSec =
      typeof parsed.expires_in === 'number' && parsed.expires_in > 0
        ? parsed.expires_in
        : 300;
    this.cachedToken = {
      value,
      expiresAtMs: now + expiresInSec * 1000,
    };
    return value;
  }

  private clientId(): string | undefined {
    return this.config.get<string>('BOG_CLIENT_ID')?.trim();
  }

  private clientSecret(): string | undefined {
    return this.config.get<string>('BOG_CLIENT_SECRET')?.trim();
  }
}