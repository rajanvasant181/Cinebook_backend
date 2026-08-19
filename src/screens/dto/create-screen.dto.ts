import { IsArray, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ScreenFormat, SeatType } from '@prisma/client';

export class CustomSeatConfigDto {
  rowName!: string;
  seatNumber!: number;
  seatType?: SeatType;
  isAisle?: boolean;
  isActive?: boolean;
}

export class CreateScreenDto {
  @IsString()
  @IsNotEmpty()
  cinemaId!: string;

  @IsString()
  @IsNotEmpty()
  name!: string; // e.g. "Screen 1 (IMAX Laser)"

  @IsEnum(ScreenFormat)
  @IsOptional()
  format?: ScreenFormat;

  @IsNumber()
  @Min(1)
  totalRows!: number; // e.g. 10

  @IsNumber()
  @Min(1)
  totalCols!: number; // e.g. 15

  @IsArray()
  @IsOptional()
  vipRows?: string[]; // e.g. ["A", "B"] or ["J", "I"]

  @IsArray()
  @IsOptional()
  premiumRows?: string[]; // e.g. ["C", "D", "E"]

  @IsArray()
  @IsOptional()
  reclinerRows?: string[]; // e.g. ["A"]

  @IsArray()
  @IsOptional()
  customSeats?: CustomSeatConfigDto[];
}
