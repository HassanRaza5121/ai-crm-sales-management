import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { normalizeEmail } from '../../common/utils/normalize-email';

export class LoginDto {
  @ApiProperty({ example: 'admin@crm.example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'YourPassword123' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
