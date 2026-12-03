import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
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
import { QUIZ_OPTION_COUNT } from '../../shared/quiz.constants';

export class CreateQuizDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}

export class UpdateQuizDto {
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
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  slug?: string;
}

export class QuizOptionInputDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsInt()
  @Min(0)
  @Max(QUIZ_OPTION_COUNT - 1)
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
  @Max(20)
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
  @ArrayMinSize(QUIZ_OPTION_COUNT)
  @ArrayMaxSize(QUIZ_OPTION_COUNT)
  @ValidateNested({ each: true })
  @Type(() => QuizOptionInputDto)
  options!: QuizOptionInputDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(QUIZ_OPTION_COUNT - 1)
  correctOptionSortOrder?: number;
}

export class UpdateQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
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
  @ArrayMinSize(QUIZ_OPTION_COUNT)
  @ArrayMaxSize(QUIZ_OPTION_COUNT)
  @ValidateNested({ each: true })
  @Type(() => QuizOptionInputDto)
  options?: QuizOptionInputDto[];

  @IsOptional()
  @IsUUID()
  correctOptionId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(QUIZ_OPTION_COUNT - 1)
  correctOptionSortOrder?: number;
}

export class SetCorrectOptionDto {
  @IsUUID()
  optionId!: string;
}
