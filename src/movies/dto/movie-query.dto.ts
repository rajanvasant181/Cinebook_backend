import { IsEnum, IsOptional, IsString } from 'class-validator';
import { MovieStatus } from '@prisma/client';

export class MovieQueryDto {
  @IsEnum(MovieStatus)
  @IsOptional()
  status?: MovieStatus;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  genre?: string;

  @IsString()
  @IsOptional()
  language?: string;
}
