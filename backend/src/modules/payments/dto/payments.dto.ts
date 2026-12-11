import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePaymentCheckoutDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  serviceSlug!: string;

  /** When true, BOG save_card=subscription so renewals can charge offline. */
  @IsOptional()
  @IsBoolean()
  saveCardForSubscription?: boolean;
}

export class CompleteMockPaymentDto {
  @IsIn(['success', 'failure'])
  outcome!: 'success' | 'failure';

  @IsUUID()
  mockCheckoutToken!: string;
}

export const PAYMENT_INVOICE_PERIODS = ['all', '7d', '30d', 'older'] as const;

export type PaymentInvoicePeriod = (typeof PAYMENT_INVOICE_PERIODS)[number];

export const PAYMENT_INVOICE_SORTS = ['paidAt', 'amountGel'] as const;

export type PaymentInvoiceSort = (typeof PAYMENT_INVOICE_SORTS)[number];

export class ListPaymentInvoicesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @IsOptional()
  @IsIn(PAYMENT_INVOICE_PERIODS)
  period?: PaymentInvoicePeriod;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  amountMin?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  amountMax?: number;

  @IsOptional()
  @IsIn(PAYMENT_INVOICE_SORTS)
  sort?: PaymentInvoiceSort;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}