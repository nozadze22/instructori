import { IsNotEmpty, IsUUID } from 'class-validator';

export class SaveAttemptAnswerDto {
  @IsUUID()
  @IsNotEmpty()
  selectedOptionId!: string;
}
