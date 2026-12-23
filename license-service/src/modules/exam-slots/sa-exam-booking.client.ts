import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SaExamCenter = {
  serviceCenterId: number;
  serviceCenterName: string;
};

export type SaExamDate = {
  bookingDate: string;
  bookingDateStatus: number;
};

export type SaExamTimeFrame = {
  timeFrameId: number;
  timeFrameName: string;
};

const DEFAULT_BASE_URL = 'https://exam-booking.sa.gov.ge';
const REQUEST_TIMEOUT_MS = 20_000;

@Injectable()
export class SaExamBookingClient {
  private readonly logger = new Logger(SaExamBookingClient.name);

  constructor(private readonly config: ConfigService) {}

  async listCenters(categoryCode: number, isFirstAttempt: 0 | 1) {
    return this.getJson<SaExamCenter[]>('/practical/centers', {
      CategoryCode: String(categoryCode),
      isFirstAttempt: String(isFirstAttempt),
    });
  }

  async listDates(
    categoryCode: number,
    saCenterId: number,
    isFirstAttempt: 0 | 1,
  ) {
    return this.getJson<SaExamDate[]>('/practical/dates', {
      CategoryCode: String(categoryCode),
      CenterId: String(saCenterId),
      isFirstAttempt: String(isFirstAttempt),
    });
  }

  async listDateFrames(
    categoryCode: number,
    saCenterId: number,
    examDateIso: string,
    isFirstAttempt: 0 | 1,
  ) {
    return this.getJson<SaExamTimeFrame[]>('/practical/date-frames', {
      CategoryCode: String(categoryCode),
      CenterId: String(saCenterId),
      ExamDate: examDateIso,
      isFirstAttempt: String(isFirstAttempt),
    });
  }

  private async getJson<T>(
    path: string,
    query: Record<string, string>,
  ): Promise<T> {
    const base =
      this.config.get<string>('EXAM_BOOKING_BASE_URL')?.trim() ||
      DEFAULT_BASE_URL;
    const url = new URL(path, `${base.replace(/\/$/, '')}/`);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await this.getJsonOnce<T>(url, path);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        if (!/timeout|aborted|fetch failed/i.test(message) || attempt === 1) {
          throw error;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  }

  private async getJsonOnce<T>(url: URL, path: string): Promise<T> {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'InstructorebiExamSlots/1.0',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      throw new Error(
        `SA booking rate limited${retryAfter ? ` retry-after=${retryAfter}` : ''}`,
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(`SA booking access blocked (${response.status})`);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(
        `SA booking ${path} failed: ${response.status} ${text.slice(0, 120)}`,
      );
    }

    const payload = (await response.json()) as T;
    if (!Array.isArray(payload)) {
      this.logger.warn(`SA booking ${path} returned non-array payload`);
      return [] as T;
    }
    return payload;
  }
}