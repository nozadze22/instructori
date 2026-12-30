import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  TICKET_NUMBER_MAX,
  TICKET_NUMBER_MIN,
} from '../../shared/theory.constants';

export class AssistantTheoryOverviewDto {
  @IsOptional()
  @IsString()
  @MaxLength(8)
  license?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  userId?: string;
}

export class AssistantTheoryLookupDto {
  @IsOptional()
  @IsString()
  @MaxLength(8)
  license?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  query?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  sourceId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(TICKET_NUMBER_MIN)
  @Max(TICKET_NUMBER_MAX)
  ticketNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  questionNumber?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  userId?: string;
}
