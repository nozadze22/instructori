import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { LicenseCategory, TicketCategory } from '@prisma/client';
import {
  QUESTION_OPTION_COUNT,
  TICKET_NUMBER_MAX,
  TICKET_NUMBER_MIN,
} from '../../shared/theory.constants';

export class CreateTicketDto {
  @IsInt()
  @Min(TICKET_NUMBER_MIN)
  @Max(TICKET_NUMBER_MAX)
  number!: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(LicenseCategory)
  licenseCategory?: LicenseCategory;

  @IsOptional()
  @IsEnum(TicketCategory)
  category?: TicketCategory;
}

export class UpdateTicketDto {
  @IsOptional()
  @IsInt()
  @Min(TICKET_NUMBER_MIN)
  @Max(TICKET_NUMBER_MAX)
  number?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsEnum(LicenseCategory)
  licenseCategory?: LicenseCategory;

  @IsOptional()
  @IsEnum(TicketCategory)
  category?: TicketCategory;
}

export class QuestionOptionInputDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsInt()
  @Min(0)
  @Max(QUESTION_OPTION_COUNT - 1)
  sortOrder!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  text!: string;
}

export class CreateQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(2000)
  prompt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  explanation?: string | null;

  @IsArray()
  @ArrayMinSize(QUESTION_OPTION_COUNT)
  @ArrayMaxSize(QUESTION_OPTION_COUNT)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInputDto)
  options!: QuestionOptionInputDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(QUESTION_OPTION_COUNT - 1)
  correctOptionSortOrder?: number;
}

export class UpdateQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(2000)
  prompt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  explanation?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(QUESTION_OPTION_COUNT)
  @ArrayMaxSize(QUESTION_OPTION_COUNT)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInputDto)
  options?: QuestionOptionInputDto[];

  @IsOptional()
  @IsUUID()
  correctOptionId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(QUESTION_OPTION_COUNT - 1)
  correctOptionSortOrder?: number;
}

export class SetCorrectOptionDto {
  @IsUUID()
  optionId!: string;
}