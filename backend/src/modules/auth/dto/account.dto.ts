import { Equals, IsString, MinLength } from 'class-validator';

export const DELETE_ACCOUNT_CONFIRMATION = 'DELETE_MY_ACCOUNT';

export class DeleteAccountDto {
  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @Equals(DELETE_ACCOUNT_CONFIRMATION, {
    message: 'confirmation must match the required phrase',
  })
  confirmation!: string;
}