import { IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateBankDemoSessionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  serviceSlug!: string;
}

export class CompleteBankDemoSessionDto {
  @IsIn(['success', 'failure'])
  outcome!: 'success' | 'failure';

  @IsUUID()
  completionToken!: string;
}