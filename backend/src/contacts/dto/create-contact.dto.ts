import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { normalizeEmail } from '../../common/utils/normalize-email';
import { trimString } from '../../common/utils/trim';

export class CreateContactDto {
  @ApiProperty({ example: 'Sara Malik' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'sara.malik@example.com' })
  @IsOptional()
  @Transform(normalizeEmail)
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+92 300 0000001' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ nullable: true, description: 'Company id (null removes the link)' })
  @IsOptional()
  @IsUUID()
  companyId?: string | null;
}
