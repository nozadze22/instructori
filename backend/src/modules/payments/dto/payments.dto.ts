import { IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreatePaymentCheckoutDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  serviceSlug!: string;
}

export class CompleteMockPaymentDto {
  @IsIn(['success', 'failure'])
  outcome!: 'success' | 'failure';

  @IsUUID()
  mockCheckoutToken!: string;
}