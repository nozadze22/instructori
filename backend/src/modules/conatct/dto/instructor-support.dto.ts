import {
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export const INSTRUCTOR_SUPPORT_CATEGORIES = [
  'double_charge',
  'package_not_active',
  'refund',
  'subscription',
  'technical',
  'other',
] as const;

export type InstructorSupportCategory =
  (typeof INSTRUCTOR_SUPPORT_CATEGORIES)[number];

function instructorSupportNeedsPaymentReference(
  category: InstructorSupportCategory,
): boolean {
  return category === 'refund' || category === 'subscription';
}

export class CreateInstructorSupportDto {
  @IsString()
  @IsIn(INSTRUCTOR_SUPPORT_CATEGORIES)
  category!: InstructorSupportCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(8000)
  message!: string;

  @ValidateIf((o: CreateInstructorSupportDto) =>
    instructorSupportNeedsPaymentReference(o.category),
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  paymentReference?: string;
}