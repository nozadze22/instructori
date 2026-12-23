import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PRACTICAL_EXAM_CATEGORY_CODES } from '../exam-slots.defaults';

export class UpsertExamSlotWatchDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  centerIds!: string[];

  @Type(() => Number)
  @IsInt()
  @IsIn(PRACTICAL_EXAM_CATEGORY_CODES)
  categoryCode!: number;

  @IsOptional()
  @IsBoolean()
  isFirstAttempt?: boolean | null;
}

export class DeleteExamSlotWatchDto {
  @IsString()
  centerId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  categoryCode!: number;
}