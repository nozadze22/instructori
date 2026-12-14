import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { LicenseCategory } from '@prisma/client';

export class SaveExamAnswerDto {
  @IsUUID()
  selectedOptionId!: string;
}

export class StartExamDto {
  @IsOptional()
  @IsEnum(LicenseCategory)
  licenseCategory?: LicenseCategory;
}
