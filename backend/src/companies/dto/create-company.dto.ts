import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';
import { trimString } from '../../common/utils/trim';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Northwind Traders' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ example: 'https://northwind.example.com' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(200)
  website?: string;

  @ApiPropertyOptional({ example: 'Retail' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;
}
