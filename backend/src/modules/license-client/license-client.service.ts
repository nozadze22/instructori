import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type LicenseExamSlotsAdminStatus = {
  running: boolean;
  interrupted: boolean;
  bookingUrl: string;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastSuccessAt: string | null;
  nextSyncAt: string | null;
  lastError: string | null;
  baselineReady: boolean;
  slotCount: number;
  centerCount: number;
  categories: Array<{
    code: number;
    nameKa: string;
    firstAttemptSlots: number;
    repeatAttemptSlots: number;
    slotCount: number;
  }>;
};

export type LicenseExamSlotsMeta = {
  centers: Array<{ id: string; name: string; saCenterId: number }>;
};

@Injectable()
export class LicenseClientService {
  private readonly logger = new Logger(LicenseClientService.name);

  constructor(private readonly config: ConfigService) {}

  async getAdminStatus(): Promise<LicenseExamSlotsAdminStatus> {
    return this.request<LicenseExamSlotsAdminStatus>('GET', '/internal/exam-slots');
  }

  async startSync(): Promise<{ started: boolean; alreadyRunning: boolean }> {
    return this.request('POST', '/internal/exam-slots/sync');
  }

  async getMeta(): Promise<LicenseExamSlotsMeta> {
    const baseUrl = this.baseUrl();
    const response = await fetch(`${baseUrl}/public/exam-slots/meta`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      throw new ServiceUnavailableException('License service unavailable');
    }
    return (await response.json()) as LicenseExamSlotsMeta;
  }

  private async request<T>(method: string, path: string): Promise<T> {
    const baseUrl = this.baseUrl();
    const secret = this.config.get<string>('LICENSE_INTERNAL_SECRET')?.trim();
    if (!secret) {
      throw new ServiceUnavailableException(
        'LICENSE_INTERNAL_SECRET unset — cannot call license service',
      );
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          'X-License-Secret': secret,
        },
        signal: AbortSignal.timeout(12_000),
      });
    } catch (error) {
      this.logger.warn(
        `License service request failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException('License service unavailable');
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      this.logger.warn(
        `License service returned ${response.status}: ${text.slice(0, 200)}`,
      );
      throw new ServiceUnavailableException('License service unavailable');
    }

    return (await response.json()) as T;
  }

  private baseUrl(): string {
    const raw = this.config.get<string>('LICENSE_SERVICE_URL')?.trim();
    if (!raw) {
      throw new ServiceUnavailableException('LICENSE_SERVICE_URL unset');
    }
    return raw.replace(/\/$/, '');
  }
}