import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import type { AccessSource, AccessStatus } from '../dto/auth-types';

export class AdminLoginDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;

  @IsOptional()
  @IsString()
  turnstileToken?: string;
}

export class AdminCreateDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;

  @IsOptional()
  @IsString()
  turnstileToken?: string;
}

export class UpdateUserAccessDto {
  @IsIn(['PENDING', 'ACTIVE', 'BLOCKED'])
  accessStatus!: AccessStatus;

  @IsOptional()
  @IsIn(['ADMIN', 'PAYMENT'])
  accessSource?: AccessSource;
}

export const SYSTEM_MESSAGE_AUDIENCES = [
  'INSTRUCTORS',
  'USERS',
  'ALL',
] as const;

export type SystemMessageAudience = (typeof SYSTEM_MESSAGE_AUDIENCES)[number];

export class BroadcastSystemMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  body!: string;

  @IsIn(SYSTEM_MESSAGE_AUDIENCES)
  audience!: SystemMessageAudience;
}

export class UpdateSystemMessageBroadcastDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  body!: string;
}

export const ADMIN_EMAIL_AUDIENCES = [
  'ALL',
  'INSTRUCTORS',
  'USERS',
  'SELECTED',
] as const;

export type AdminEmailAudience = (typeof ADMIN_EMAIL_AUDIENCES)[number];

export const ADMIN_STUDENT_FILTERS = [
  'all',
  'CONFIRMED',
  'PENDING_EMAIL',
  'instructors',
] as const;

export type AdminStudentFilter = (typeof ADMIN_STUDENT_FILTERS)[number];

export const ADMIN_STUDENT_SORTS = [
  'createdAt',
  'fullName',
  'email',
  'instructor',
  'studentCount',
] as const;

export const ADMIN_STUDENT_PERIODS = ['all', '7d', '30d', 'older'] as const;

export type AdminStudentPeriod = (typeof ADMIN_STUDENT_PERIODS)[number];

export type AdminStudentSort = (typeof ADMIN_STUDENT_SORTS)[number];

export const ADMIN_STUDENT_ORDERS = ['asc', 'desc'] as const;

export type AdminStudentOrder = (typeof ADMIN_STUDENT_ORDERS)[number];

export class ListAdminUsersQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') return false;
    return value === true || value === 'true' || value === '1';
  })
  @IsBoolean()
  deleted?: boolean;
}

export class ListAdminStudentsQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsIn(ADMIN_STUDENT_FILTERS)
  filter?: AdminStudentFilter;

  @IsOptional()
  @IsIn(ADMIN_STUDENT_SORTS)
  sort?: AdminStudentSort;

  @IsOptional()
  @IsIn(ADMIN_STUDENT_ORDERS)
  order?: AdminStudentOrder;

  @IsOptional()
  @IsIn(ADMIN_STUDENT_PERIODS)
  period?: AdminStudentPeriod;
}

export class AdminBroadcastEmailDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20_000)
  body!: string;

  @IsIn(ADMIN_EMAIL_AUDIENCES)
  audience!: AdminEmailAudience;

  @ValidateIf((dto: AdminBroadcastEmailDto) => dto.audience === 'SELECTED')
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  userIds?: string[];
}
