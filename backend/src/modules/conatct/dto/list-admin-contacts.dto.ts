import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const ADMIN_CONTACT_CHANNELS = ['all', 'support', 'public'] as const;
export type AdminContactChannel = (typeof ADMIN_CONTACT_CHANNELS)[number];

export class ListAdminContactsQueryDto {
  @IsOptional()
  @IsIn(ADMIN_CONTACT_CHANNELS)
  channel?: AdminContactChannel;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? Math.floor(n) : undefined;
  })
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}