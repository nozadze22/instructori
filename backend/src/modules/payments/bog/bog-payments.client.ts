import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const TOKEN_URL =
  'https://oauth2.bog.ge/auth/realms/bog/protocol/openid-connect/token';
const ORDERS_URL = 'https://api.bog.ge/payments/v1/ecommerce/orders';

type CachedToken = { value: string; expiresAtMs: number };

export type BogCreateOrderInput = {
  externalOrderId: string;
  amountGel: number;
  productId: string;
  productName: string;
  callbackUrl: string;
  successUrl: string;
  failUrl: string;
};

export type BogCreateOrderResult = {
  bogOrderId: string;
  redirectUrl: string;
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
    const response = await fetch(ORDERS_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'ka',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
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
      }),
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