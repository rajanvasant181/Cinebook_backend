import { IsArray, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ScreenFormat } from '@prisma/client';
import { CustomSeatConfigDto } from './create-screen.dto.js';

export class UpdateScreenDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsEnum(ScreenFormat)
  @IsOptional()
  format?: ScreenFormat;

  @IsNumber()
  @Min(1)
  @IsOptional()
  totalRows?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  totalCols?: number;

  @IsArray()
  @IsOptional()
  vipRows?: string[];

  @IsArray()
  @IsOptional()
  premiumRows?: string[];

  @IsArray()
  @IsOptional()
  reclinerRows?: string[];

  @IsArray()
  @IsOptional()
  wheelchairSeats?: string[];

  @IsArray()
  @IsOptional()
  customSeats?: CustomSeatConfigDto[];
}
