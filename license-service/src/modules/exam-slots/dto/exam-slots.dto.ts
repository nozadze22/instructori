import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PRACTICAL_EXAM_CATEGORY_CODES } from '../exam-slots.defaults';

export class PublicExamSlotsQueryDto {
  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn(PRACTICAL_EXAM_CATEGORY_CODES)
  categoryCode?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === '1' || value === 1 || value === true || value === 'true') {
      return true;
    }
    if (value === '0' || value === 0 || value === false || value === 'false') {
      return false;
    }
    return undefined;
  })
  @IsBoolean()
  isFirstAttempt?: boolean;

  @IsOptional()
  @IsIn(['all', 'scheduled', 'unscheduled'])
  kind?: 'all' | 'scheduled' | 'unscheduled';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  perPage?: number;
}