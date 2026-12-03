import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const INSTRUCTOR_CATALOG_SORTS = [
  'rating',
  'newest',
  'oldest',
] as const;

export type InstructorCatalogSort = (typeof INSTRUCTOR_CATALOG_SORTS)[number];

export class InstructorCatalogQueryDto {
  @IsOptional()
  @IsIn(INSTRUCTOR_CATALOG_SORTS)
  sort?: InstructorCatalogSort;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
